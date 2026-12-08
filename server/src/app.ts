import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from './config/env.js';
import { clerkAuth, requireAuth } from './middleware/auth.js';
import { AppError, errorHandler, notFound } from './middleware/errors.js';
import { UserProfile } from './models/UserProfile.js';
import { Subject } from './models/Subject.js';
import { Examination } from './models/Examination.js';
import { StudyPlan } from './models/StudyPlan.js';
import { StudyLog } from './models/StudyLog.js';
import { AIConversation } from './models/AIConversation.js';
import { Quiz } from './models/Quiz.js';
import { QuizAttempt } from './models/QuizAttempt.js';
import { WeeklyReport } from './models/WeeklyReport.js';
import { generateWithGemini } from './services/gemini.js';
import { createFallbackPlan } from './services/planner.js';
import { buildWeeklyBuckets, summarizeStudyStreak } from './services/analytics.js';
import { generateQuizWithGemini, scoreQuiz, summarizeWeakTopic } from './services/quizzes.js';
import { calculateWeeklyReport, getReportQueryBounds, getWeekRange } from './services/reports.js';
import { academicProfilePatchSchema, subjectSchema } from './validators/academic.js';

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
if (env.CLERK_SECRET_KEY) app.use(clerkAuth);
app.use('/api/v1/ai', rateLimit({ windowMs: 60_000, limit: 15 }));

const ok = (res: express.Response, data: unknown, message = 'Operation completed successfully') =>
  res.json({ success: true, message, data });

app.get('/api/v1/health', (_req, res) => ok(res, {
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
}));

const api = express.Router();
api.use(requireAuth);

api.get('/users/me', async (_req, res) => ok(res, await UserProfile.findOne({ clerkUserId: res.locals.userId })));
api.patch('/users/me', async (req, res) => {
  const body = academicProfilePatchSchema.parse(req.body);
  const profile = await UserProfile.findOneAndUpdate({ clerkUserId: res.locals.userId }, body, { new: true, upsert: true });
  ok(res, profile);
});

api.post('/onboarding', async (req, res) => {
  const schema = z.object({ name: z.string().min(1), email: z.string().email().optional(), educationLevel: z.string().min(1), course: z.string().min(1), timezone: z.string(), availableDays: z.array(z.string()).min(1), dailyStudyHours: z.number().positive().max(24), preferredStudyTime: z.string(), academicGoals: z.string().optional(), subjects: z.array(z.object({ name: z.string().min(1), difficulty: z.enum(['easy', 'medium', 'hard']), preparationLevel: z.number().int().min(1).max(5), targetLevel: z.number().int().min(1).max(5), priority: z.enum(['low', 'medium', 'high']), topics: z.array(z.string()).optional() })).min(1) });
  const body = schema.parse(req.body);
  const profile = await UserProfile.findOneAndUpdate({ clerkUserId: res.locals.userId }, { ...body, subjectsSeed: body.subjects, onboardingCompleted: true }, { new: true, upsert: true, setDefaultsOnInsert: true });
  if (await Subject.countDocuments({ userId: res.locals.userId }) === 0) {
    await Subject.insertMany(body.subjects.map((subject) => ({ ...subject, userId: res.locals.userId })));
  }
  ok(res, profile, 'Onboarding completed');
});
api.get('/onboarding/status', async (_req, res) => {
  const profile = await UserProfile.findOne({ clerkUserId: res.locals.userId });
  ok(res, { completed: Boolean(profile?.onboardingCompleted), profile });
});

api.get('/subjects', async (req, res) => {
  const filter = req.query.includeArchived === 'true'
    ? { userId: res.locals.userId }
    : { userId: res.locals.userId, archived: { $ne: true } };
  ok(res, await Subject.find(filter).sort({ semesterNumber: 1, priority: 1, name: 1 }));
});
api.post('/subjects', async (req, res) => {
  const body = subjectSchema.parse(req.body);
  const payload = {
    ...body,
    description: body.description ?? '',
    targetLevel: body.targetLevel ?? 5,
    targetWeeklyHours: body.targetWeeklyHours ?? 5,
    topics: body.topics ?? [],
    units: body.units ?? [],
    archived: false,
    userId: res.locals.userId,
  };
  const subject = await Subject.create(payload);
  ok(res, subject, 'Subject added');
});
api.get('/subjects/:id', async (req, res) => {
  const item = await Subject.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!item) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  ok(res, item);
});
api.patch('/subjects/:id', async (req, res) => {
  const body = subjectSchema.partial().parse(req.body);
  const item = await Subject.findOneAndUpdate(
    { _id: req.params.id, userId: res.locals.userId },
    body,
    { new: true, runValidators: true },
  );
  if (!item) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  ok(res, item, 'Subject updated');
});
api.delete('/subjects/:id', async (req, res) => {
  const item = await Subject.findOneAndDelete({ _id: req.params.id, userId: res.locals.userId });
  if (!item) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  ok(res, null, 'Subject deleted');
});

const quizGenerationSchema = z.object({
  subjectId: z.string().regex(/^[a-f\d]{24}$/i),
  unitId: z.string().regex(/^[a-f\d]{24}$/i),
  topicId: z.string().regex(/^[a-f\d]{24}$/i),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  questionCount: z.number().int().min(3).max(10).default(5),
});
const quizAttemptSchema = z.object({
  answers: z.array(z.object({
    questionId: z.string().regex(/^[a-f\d]{24}$/i),
    selectedOption: z.number().int().min(0).max(3),
  })).min(1).max(10),
});
api.post('/quizzes/generate', async (req, res) => {
  const body = quizGenerationSchema.parse(req.body);
  const subject = await Subject.findOne({
    _id: body.subjectId,
    userId: res.locals.userId,
    archived: { $ne: true },
  });
  if (!subject) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  const unit = subject.units.find(item => String(item._id) === body.unitId);
  const topic = unit?.topics.find(item => String(item._id) === body.topicId);
  if (!unit || !topic) throw new AppError(404, 'Syllabus topic not found', 'NOT_FOUND');

  let questions;
  try {
    questions = await generateQuizWithGemini({
      subject: subject.name,
      unit: unit.title,
      topic: topic.title,
      difficulty: body.difficulty,
      questionCount: body.questionCount,
    });
  } catch (error) {
    console.error('Quiz generation failed', {
      name: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message.slice(0, 300) : 'Unknown provider error',
    });
    throw new AppError(503, 'A quiz could not be generated right now. Please try again later.', 'QUIZ_GENERATION_FAILED');
  }

  const quiz = await Quiz.create({
    userId: res.locals.userId,
    subjectId: subject._id,
    subjectNameSnapshot: subject.name,
    unitId: unit._id,
    unitNameSnapshot: unit.title,
    topicId: topic._id,
    topicNameSnapshot: topic.title,
    difficulty: body.difficulty,
    questions,
  });
  ok(res, {
    quizId: quiz._id,
    subjectName: quiz.subjectNameSnapshot,
    unitName: quiz.unitNameSnapshot,
    topicName: quiz.topicNameSnapshot,
    questions: quiz.questions.map(question => ({
      questionId: question._id,
      prompt: question.prompt,
      options: question.options,
      difficulty: question.difficulty,
    })),
  }, 'Quiz generated');
});
api.post('/quizzes/:id/attempts', async (req, res) => {
  const body = quizAttemptSchema.parse(req.body);
  const quiz = await Quiz.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!quiz) throw new AppError(404, 'Quiz not found', 'NOT_FOUND');
  let result;
  try {
    result = scoreQuiz(quiz.questions.map(question => ({
      id: String(question._id),
      prompt: question.prompt,
      options: question.options,
      correctOption: question.correctOption,
      explanation: question.explanation,
      difficulty: question.difficulty,
    })), body.answers);
  } catch (error) {
    throw new AppError(400, error instanceof Error ? error.message : 'Invalid quiz answers', 'INVALID_QUIZ_ANSWERS');
  }

  const previousAttempts = await QuizAttempt.find({
    userId: res.locals.userId,
    topicId: quiz.topicId,
  }).sort({ submittedAt: -1 }).limit(4).select('accuracyPercent').lean();
  const topicSummary = summarizeWeakTopic([
    { accuracyPercent: result.accuracyPercent },
    ...previousAttempts.map(attempt => ({ accuracyPercent: attempt.accuracyPercent })),
  ]);
  const attempt = await QuizAttempt.create({
    userId: res.locals.userId,
    quizId: quiz._id,
    subjectId: quiz.subjectId,
    subjectNameSnapshot: quiz.subjectNameSnapshot,
    unitId: quiz.unitId,
    unitNameSnapshot: quiz.unitNameSnapshot,
    topicId: quiz.topicId,
    topicNameSnapshot: quiz.topicNameSnapshot,
    answers: result.answers.map(answer => ({
      questionId: answer.questionId,
      selectedOption: answer.selectedOption,
      correctOption: answer.correctOption,
      isCorrect: answer.isCorrect,
      explanation: answer.explanation,
    })),
    score: result.score,
    totalQuestions: result.totalQuestions,
    accuracyPercent: result.accuracyPercent,
    weakTopic: topicSummary.isWeak,
  });
  ok(res, {
    attemptId: attempt._id,
    score: attempt.score,
    totalQuestions: attempt.totalQuestions,
    accuracyPercent: attempt.accuracyPercent,
    weakTopic: attempt.weakTopic,
    recentAttempts: topicSummary.attempts,
    recentAverageAccuracy: topicSummary.averageAccuracy,
    answers: result.answers,
  }, 'Quiz submitted');
});
api.get('/quizzes/history', async (req, res) => {
  const query = z.object({
    subjectId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    topicId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  }).parse(req.query);
  const attempts = await QuizAttempt.find({
    userId: res.locals.userId,
    ...(query.subjectId ? { subjectId: query.subjectId } : {}),
    ...(query.topicId ? { topicId: query.topicId } : {}),
  }).sort({ submittedAt: -1 }).limit(100).select('-answers.correctOption -answers.explanation');
  ok(res, attempts);
});
api.get('/quizzes/weak-topics', async (_req, res) => {
  const attempts = await QuizAttempt.find({ userId: res.locals.userId })
    .sort({ submittedAt: -1 }).limit(500)
    .select('subjectId subjectNameSnapshot unitId unitNameSnapshot topicId topicNameSnapshot accuracyPercent submittedAt')
    .lean();
  const grouped = new Map<string, typeof attempts>();
  for (const attempt of attempts) {
    const key = String(attempt.topicId);
    const group = grouped.get(key) ?? [];
    if (group.length < 5) group.push(attempt);
    grouped.set(key, group);
  }
  const weakTopics = [...grouped.values()].flatMap(topicAttempts => {
    const summary = summarizeWeakTopic(topicAttempts);
    if (!summary.isWeak) return [];
    const latest = topicAttempts[0];
    if (!latest) return [];
    return [{
      subjectId: latest.subjectId,
      subjectName: latest.subjectNameSnapshot,
      unitId: latest.unitId,
      unitName: latest.unitNameSnapshot,
      topicId: latest.topicId,
      topicName: latest.topicNameSnapshot,
      ...summary,
    }];
  });
  ok(res, weakTopics);
});

const examSchema = z.object({ title: z.string().min(1), date: z.coerce.date().refine((date) => date >= new Date(new Date().toDateString()), 'Examination date cannot be in the past'), subjectIds: z.array(z.string()).optional(), syllabusTopics: z.array(z.string()).optional(), notes: z.string().optional() });
api.get('/exams', async (_req, res) => ok(res, await Examination.find({ userId: res.locals.userId }).sort({ date: 1 })));
api.post('/exams', async (req, res) => {
  const body = examSchema.parse(req.body);
  const payload = { title: body.title, date: body.date, subjectIds: body.subjectIds ?? [], syllabusTopics: body.syllabusTopics ?? [], notes: body.notes ?? '', userId: res.locals.userId };
  const exam = await Examination.create(payload);
  ok(res, exam, 'Examination added');
});
api.get('/exams/:id', async (req, res) => {
  const item = await Examination.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!item) throw new AppError(404, 'Examination not found', 'NOT_FOUND');
  ok(res, item);
});
api.patch('/exams/:id', async (req, res) => {
  const item = await Examination.findOneAndUpdate({ _id: req.params.id, userId: res.locals.userId }, examSchema.partial().parse(req.body), { new: true });
  if (!item) throw new AppError(404, 'Examination not found', 'NOT_FOUND');
  ok(res, item, 'Examination updated');
});
api.delete('/exams/:id', async (req, res) => {
  const item = await Examination.findOneAndDelete({ _id: req.params.id, userId: res.locals.userId });
  if (!item) throw new AppError(404, 'Examination not found', 'NOT_FOUND');
  ok(res, null, 'Examination deleted');
});

api.get('/plans', async (_req, res) => ok(res, await StudyPlan.find({ userId: res.locals.userId }).sort({ createdAt: -1 })));
api.post('/plans/generate', async (req, res) => {
  const input = z.object({ startDate: z.string().optional() }).parse(req.body);
  const [profile, subjects, exams] = await Promise.all([
    UserProfile.findOne({ clerkUserId: res.locals.userId }),
    Subject.find({ userId: res.locals.userId, archived: { $ne: true } }),
    Examination.find({ userId: res.locals.userId }).sort({ date: 1 }),
  ]);
  const payload = { profile, subjects, exams, startDate: input.startDate };
  let generated;
  let source: 'ai' | 'fallback' = 'fallback';
  try {
    generated = await generateWithGemini(payload);
    source = 'ai';
  } catch (error) {
    generated = createFallbackPlan({ subjects, dailyStudyHours: profile?.dailyStudyHours || 2, availableDays: profile?.availableDays || ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], preferredStudyTime: profile?.preferredStudyTime || 'morning', ...(input.startDate ? { startDate: input.startDate } : {}) });
  }
  const plan = await StudyPlan.create({ ...generated, userId: res.locals.userId, source });
  ok(res, plan, source === 'ai' ? 'AI study plan generated' : 'Fallback study plan generated');
});
api.get('/plans/:id', async (req, res) => {
  const plan = await StudyPlan.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!plan) throw new AppError(404, 'Plan not found', 'NOT_FOUND');
  ok(res, plan);
});
api.patch('/plans/:id', async (req, res) => {
  const body = z.object({ title: z.string().optional(), status: z.enum(['draft', 'active', 'archived']).optional() }).parse(req.body);
  const plan = await StudyPlan.findOneAndUpdate({ _id: req.params.id, userId: res.locals.userId }, body, { new: true });
  if (!plan) throw new AppError(404, 'Plan not found', 'NOT_FOUND');
  ok(res, plan);
});
api.patch('/plans/:id/sessions/:sessionId', async (req, res) => {
  const body = z.object({ status: z.enum(['pending', 'completed', 'skipped']).optional(), topic: z.string().optional(), date: z.string().optional(), startTime: z.string().optional(), endTime: z.string().optional(), durationMinutes: z.number().positive().optional() }).parse(req.body);
  const plan = await StudyPlan.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!plan) throw new AppError(404, 'Plan not found', 'NOT_FOUND');
  const session = plan.sessions.id(req.params.sessionId);
  if (!session) throw new AppError(404, 'Session not found', 'NOT_FOUND');
  Object.assign(session, body, body.status === 'completed' ? { completedAt: new Date() } : {});
  await plan.save();
  if (body.status === 'completed') await StudyLog.create({ userId: res.locals.userId, subjectId: String(session.subjectId), planSessionId: session._id, startedAt: new Date(Date.now() - session.durationMinutes * 60_000), endedAt: new Date(), actualDurationMinutes: session.durationMinutes });
  ok(res, plan, 'Session updated');
});

api.post('/sessions', async (req, res) => {
  const body = z.object({ subjectId: z.string().optional(), startedAt: z.coerce.date(), endedAt: z.coerce.date(), actualDurationMinutes: z.number().positive(), notes: z.string().optional(), planSessionId: z.string().optional() }).parse(req.body);
  const payload: Record<string, unknown> = { startedAt: body.startedAt, endedAt: body.endedAt, actualDurationMinutes: body.actualDurationMinutes, notes: body.notes ?? '', userId: res.locals.userId };
  if (body.subjectId) payload.subjectId = body.subjectId;
  if (body.planSessionId) payload.planSessionId = body.planSessionId;
  const log = await StudyLog.create(payload);
  ok(res, log, 'Study session logged');
});
api.get('/sessions', async (_req, res) => ok(res, await StudyLog.find({ userId: res.locals.userId }).sort({ startedAt: -1 }).limit(100)));
api.get('/sessions/history', async (_req, res) => ok(res, await StudyLog.find({ userId: res.locals.userId }).sort({ startedAt: -1 }).limit(500)));

api.get('/ai/conversation', async (_req, res) => {
  const conversation = await AIConversation.findOne({ userId: res.locals.userId }).sort({ updatedAt: -1 });
  ok(res, conversation ? { conversationId: conversation._id, messages: conversation.messages } : null);
});
api.post('/ai/chat', async (req, res) => {
  const body = z.object({ message: z.string().min(1).max(4000), conversationId: z.string().optional(), subjectId: z.string().optional() }).parse(req.body);
  if (!env.GEMINI_API_KEY) throw new AppError(503, 'Gemini is not configured. Add GEMINI_API_KEY to server/.env.', 'AI_NOT_CONFIGURED');

  let conversation = body.conversationId ? await AIConversation.findOne({ _id: body.conversationId, userId: res.locals.userId }) : null;
  let reply: string;
  try {
    const ai = new (await import('@google/genai')).GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
      httpOptions: {
        timeout: 15_000,
        retryOptions: { attempts: 2, initialDelay: 0.5, maxDelay: 1, expBase: 2, jitter: 0.2 },
      },
    });
    const result = await ai.models.generateContent({ model: env.GEMINI_MODEL, contents: [{ role: 'user', parts: [{ text: `You are a friendly study assistant. Give clear, accurate, concise educational guidance. ${body.subjectId ? `Subject context ID: ${body.subjectId}.` : ''}\n\n${body.message}` }] }] });
    reply = result.text?.trim() || '';
    if (!reply) throw new Error('Gemini returned an empty response');
  } catch (error) {
    const providerStatus = typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : undefined;
    const providerMessage = error instanceof Error
      ? error.message.replaceAll(env.GEMINI_API_KEY, '[REDACTED]').replaceAll(body.message, '[USER_MESSAGE]').slice(0, 300)
      : 'Unknown provider error';
    console.error('Gemini chat request failed', { name: error instanceof Error ? error.name : 'UnknownError', status: providerStatus, message: providerMessage });
    if (providerStatus === 429 || providerStatus === 503 || providerStatus === 408) {
      throw new AppError(503, 'Gemini is temporarily busy or rate-limited. Please wait briefly and try again.', 'AI_PROVIDER_UNAVAILABLE');
    }
    throw new AppError(502, 'Gemini rejected the request. Check the API key, model access, and quota, then try again.', 'AI_PROVIDER_ERROR');
  }
  if (!conversation) conversation = new AIConversation({ userId: res.locals.userId, messages: [] });
  conversation.messages.push({ role: 'user', content: body.message }, { role: 'assistant', content: reply });
  await conversation.save();
  ok(res, { conversationId: conversation._id, message: reply });
});

api.get('/analytics/summary', async (_req, res) => {
  const [logs, plans, profile] = await Promise.all([
    StudyLog.find({ userId: res.locals.userId }),
    StudyPlan.find({ userId: res.locals.userId }),
    UserProfile.findOne({ clerkUserId: res.locals.userId }).select('timezone'),
  ]);
  const streak = summarizeStudyStreak(logs, new Date(), profile?.timezone || 'UTC');
  const completedSessions = plans.flatMap((plan) => plan.sessions).filter((session) => session.status === 'completed').length;
  const totalMinutes = logs.reduce((sum, log) => sum + log.actualDurationMinutes, 0);
  ok(res, { totalStudyMinutes: totalMinutes, completedSessions, totalLogs: logs.length, activePlans: plans.filter((plan) => plan.status === 'active').length, ...streak });
});
api.get('/analytics/weekly', async (_req, res) => {
  const now = new Date();
  const profile = await UserProfile.findOne({ clerkUserId: res.locals.userId }).select('timezone');
  const timezone = profile?.timezone || 'UTC';
  const logs = await StudyLog.find({
    userId: res.locals.userId,
    startedAt: { $gte: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000), $lte: now },
  }).select('startedAt actualDurationMinutes').lean();
  const daily = buildWeeklyBuckets(logs, now, timezone);
  ok(res, daily);
});
api.get('/analytics/subjects', async (_req, res) => {
  const logs = await StudyLog.find({ userId: res.locals.userId }).populate('subjectId', 'name');
  const totals = new Map<string, { name: string; minutes: number }>();
  logs.forEach((log) => {
    const subject = log.subjectId as unknown as { name?: string };
    const id = String(log.subjectId?._id || 'unassigned');
    const current = totals.get(id) || { name: subject?.name || 'Unassigned', minutes: 0 };
    current.minutes += log.actualDurationMinutes;
    totals.set(id, current);
  });
  ok(res, [...totals.values()]);
});

api.get('/reports/weekly', async (req, res) => {
  const query = z.object({ weekStart: z.string().optional() }).parse(req.query);
  const profile = await UserProfile.findOne({ clerkUserId: res.locals.userId }).select('timezone').lean();
  const timezone = profile?.timezone || 'UTC';
  let range: ReturnType<typeof getWeekRange>;
  try {
    range = getWeekRange(new Date(), timezone, query.weekStart);
  } catch (error) {
    throw new AppError(400, error instanceof Error ? error.message : 'Invalid report week', 'INVALID_REPORT_WEEK');
  }

  const bounds = getReportQueryBounds(range.weekStart, range.weekEnd);
  const [plans, logs, subjects, weeklyAttempts, recentAttempts, exams] = await Promise.all([
    StudyPlan.find({
      userId: res.locals.userId,
      status: 'active',
      startDate: { $lte: range.weekEnd },
      endDate: { $gte: range.weekStart },
    }).sort({ createdAt: -1 }).lean(),
    StudyLog.find({
      userId: res.locals.userId,
      startedAt: { $gte: bounds.start, $lte: bounds.end },
    }).select('startedAt actualDurationMinutes').lean(),
    Subject.find({ userId: res.locals.userId, archived: { $ne: true } })
      .select('name priority units').lean(),
    QuizAttempt.find({
      userId: res.locals.userId,
      submittedAt: { $gte: bounds.start, $lte: bounds.end },
    }).select('subjectId subjectNameSnapshot unitId unitNameSnapshot topicId topicNameSnapshot accuracyPercent score totalQuestions submittedAt').lean(),
    QuizAttempt.find({ userId: res.locals.userId }).sort({ submittedAt: -1 }).limit(500)
      .select('subjectId subjectNameSnapshot unitId unitNameSnapshot topicId topicNameSnapshot accuracyPercent score totalQuestions submittedAt').lean(),
    Examination.find({ userId: res.locals.userId }).select('title date subjectIds').lean(),
  ]);
  const reportData = calculateWeeklyReport({
    ...range,
    timezone,
    plans,
    logs,
    subjects,
    attempts: weeklyAttempts,
    recentAttempts,
    exams,
  });
  const report = await WeeklyReport.findOneAndUpdate(
    { userId: res.locals.userId, weekStart: range.weekStart },
    { ...reportData, userId: res.locals.userId, generatedAt: new Date() },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true },
  ).lean();
  if (!report) throw new Error('Weekly report could not be persisted');
  ok(res, report);
});

app.use('/api/v1', api);
app.use(notFound);
app.use(errorHandler);
