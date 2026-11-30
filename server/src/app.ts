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
import { generateWithGemini } from './services/gemini.js';
import { createFallbackPlan } from './services/planner.js';
import { buildWeeklyBuckets } from './services/analytics.js';

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
if (env.CLERK_SECRET_KEY) app.use(clerkAuth);
app.use('/api/v1/ai', rateLimit({ windowMs: 60_000, limit: 15 }));

const ok = (res: express.Response, data: unknown, message = 'Operation completed successfully') =>
  res.json({ success: true, message, data });

app.get('/api/v1/health', (_req, res) => ok(res, { status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));

const api = express.Router();
api.use(requireAuth);

api.get('/users/me', async (_req, res) => ok(res, await UserProfile.findOne({ clerkUserId: res.locals.userId })));
api.patch('/users/me', async (req, res) => {
  const body = z.object({ name: z.string().optional(), educationLevel: z.string().optional(), course: z.string().optional(), timezone: z.string().optional(), availableDays: z.array(z.string()).optional(), dailyStudyHours: z.number().min(0).max(24).optional(), preferredStudyTime: z.string().optional(), academicGoals: z.string().optional() }).parse(req.body);
  ok(res, await UserProfile.findOneAndUpdate({ clerkUserId: res.locals.userId }, body, { new: true, upsert: true }));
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

const subjectSchema = z.object({ name: z.string().min(1), description: z.string().optional(), difficulty: z.enum(['easy', 'medium', 'hard']), preparationLevel: z.number().int().min(1).max(5), targetLevel: z.number().int().min(1).max(5).optional(), priority: z.enum(['low', 'medium', 'high']), targetWeeklyHours: z.number().min(0).max(168).optional(), topics: z.array(z.string()).optional() });
api.get('/subjects', async (_req, res) => ok(res, await Subject.find({ userId: res.locals.userId }).sort({ priority: 1, name: 1 })));
api.post('/subjects', async (req, res) => {
  const body = subjectSchema.parse(req.body);
  const payload = { name: body.name, description: body.description ?? '', difficulty: body.difficulty, preparationLevel: body.preparationLevel, targetLevel: body.targetLevel ?? 5, priority: body.priority, targetWeeklyHours: body.targetWeeklyHours ?? 5, topics: body.topics ?? [], userId: res.locals.userId };
  ok(res, await Subject.create(payload), 'Subject added');
});
api.get('/subjects/:id', async (req, res) => {
  const item = await Subject.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!item) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  ok(res, item);
});
api.patch('/subjects/:id', async (req, res) => {
  const body = subjectSchema.partial().parse(req.body);
  const item = await Subject.findOneAndUpdate({ _id: req.params.id, userId: res.locals.userId }, body, { new: true });
  if (!item) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  ok(res, item, 'Subject updated');
});
api.delete('/subjects/:id', async (req, res) => {
  const item = await Subject.findOneAndDelete({ _id: req.params.id, userId: res.locals.userId });
  if (!item) throw new AppError(404, 'Subject not found', 'NOT_FOUND');
  ok(res, null, 'Subject deleted');
});

const examSchema = z.object({ title: z.string().min(1), date: z.coerce.date().refine((date) => date >= new Date(new Date().toDateString()), 'Examination date cannot be in the past'), subjectIds: z.array(z.string()).optional(), syllabusTopics: z.array(z.string()).optional(), notes: z.string().optional() });
api.get('/exams', async (_req, res) => ok(res, await Examination.find({ userId: res.locals.userId }).sort({ date: 1 })));
api.post('/exams', async (req, res) => {
  const body = examSchema.parse(req.body);
  const payload = { title: body.title, date: body.date, subjectIds: body.subjectIds ?? [], syllabusTopics: body.syllabusTopics ?? [], notes: body.notes ?? '', userId: res.locals.userId };
  ok(res, await Examination.create(payload), 'Examination added');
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
    Subject.find({ userId: res.locals.userId }),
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
  ok(res, await StudyLog.create(payload), 'Study session logged');
});
api.get('/sessions', async (_req, res) => ok(res, await StudyLog.find({ userId: res.locals.userId }).sort({ startedAt: -1 }).limit(100)));
api.get('/sessions/history', async (_req, res) => ok(res, await StudyLog.find({ userId: res.locals.userId }).sort({ startedAt: -1 }).limit(500)));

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
  const logs = await StudyLog.find({ userId: res.locals.userId });
  const plans = await StudyPlan.find({ userId: res.locals.userId });
  const completedSessions = plans.flatMap((plan) => plan.sessions).filter((session) => session.status === 'completed').length;
  const totalMinutes = logs.reduce((sum, log) => sum + log.actualDurationMinutes, 0);
  ok(res, { totalStudyMinutes: totalMinutes, completedSessions, totalLogs: logs.length, activePlans: plans.filter((plan) => plan.status === 'active').length });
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

app.use('/api/v1', api);
app.use(notFound);
app.use(errorHandler);
