import { summarizeWeakTopic } from './quizzes.js';

type PlannedSession = {
  date: string;
  durationMinutes: number;
  status: string;
  subjectId?: unknown;
  subjectNameSnapshot: string;
  topic: string;
};

type ReportSubject = {
  _id: unknown;
  name: string;
  priority?: 'low' | 'medium' | 'high';
  units?: Array<{
    _id: unknown;
    title: string;
    topics?: Array<{
      _id: unknown;
      title: string;
      completed: boolean;
      difficulty: 'easy' | 'medium' | 'hard';
    }>;
  }>;
};

type ReportQuizAttempt = {
  subjectId: unknown;
  subjectNameSnapshot: string;
  unitId: unknown;
  unitNameSnapshot: string;
  topicId: unknown;
  topicNameSnapshot: string;
  accuracyPercent: number;
  score: number;
  totalQuestions: number;
  submittedAt: Date;
};

function dateKeyInTimezone(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find(part => part.type === 'year')?.value;
  const month = parts.find(part => part.type === 'month')?.value;
  const day = parts.find(part => part.type === 'day')?.value;
  if (!year || !month || !day) throw new Error('Could not determine report date in the selected timezone');
  return `${year}-${month}-${day}`;
}

function addDateKeyDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getWeekRange(now: Date, timezone: string, requestedWeekStart?: string) {
  const today = dateKeyInTimezone(now, timezone);
  let weekStart: string;
  if (requestedWeekStart) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(requestedWeekStart);
    const parsed = match
      ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12))
      : new Date(Number.NaN);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== requestedWeekStart || parsed.getUTCDay() !== 1) {
      throw new Error('Report week must start on a Monday using YYYY-MM-DD format');
    }
    weekStart = requestedWeekStart;
  } else {
    const localDate = new Date(`${today}T12:00:00.000Z`);
    const daysSinceMonday = (localDate.getUTCDay() + 6) % 7;
    weekStart = addDateKeyDays(today, -daysSinceMonday);
  }
  return {
    weekStart,
    weekEnd: addDateKeyDays(weekStart, 6),
    today,
  };
}

export function getReportQueryBounds(weekStart: string, weekEnd: string) {
  const start = new Date(`${weekStart}T00:00:00.000Z`);
  const end = new Date(`${weekEnd}T23:59:59.999Z`);
  start.setUTCDate(start.getUTCDate() - 1);
  end.setUTCDate(end.getUTCDate() + 1);
  return {
    start,
    end,
  };
}

export function calculateWeeklyReport(input: {
  weekStart: string;
  weekEnd: string;
  today: string;
  timezone: string;
  plans: Array<{ status: string; createdAt: Date; sessions: PlannedSession[] }>;
  logs: Array<{ startedAt: Date; actualDurationMinutes: number }>;
  subjects: ReportSubject[];
  attempts: ReportQuizAttempt[];
  recentAttempts: ReportQuizAttempt[];
  exams: Array<{ title: string; date: Date; subjectIds: unknown[] }>;
}) {
  const inRange = (date: string) => date >= input.weekStart && date <= input.weekEnd;
  const latestApplicablePlan = [...input.plans]
    .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
    .find(plan => plan.status === 'active' && plan.sessions.some(session => inRange(session.date)));
  const plannedSessions = latestApplicablePlan?.sessions.filter(session => inRange(session.date)) ?? [];
  const plannedMinutes = plannedSessions.reduce((total, session) => total + session.durationMinutes, 0);
  const completedTasks = plannedSessions.filter(session => session.status === 'completed').length;
  const incompleteTasks = plannedSessions.filter(session => session.status !== 'completed').length;
  const missedSessions = plannedSessions.filter(session => session.status === 'skipped' || (session.status === 'pending' && session.date < input.today)).length;
  const actualMinutes = input.logs
    .filter(log => inRange(dateKeyInTimezone(log.startedAt, input.timezone)))
    .reduce((total, log) => total + log.actualDurationMinutes, 0);

  const subjects = input.subjects.map(subject => ({
    subjectId: String(subject._id),
    name: subject.name,
    units: (subject.units ?? []).map(unit => {
      const topics = unit.topics ?? [];
      return {
        unitId: String(unit._id),
        title: unit.title,
        totalTopics: topics.length,
        completedTopics: topics.filter(topic => topic.completed).length,
        topics: topics.map(topic => ({
          topicId: String(topic._id),
          title: topic.title,
          completed: topic.completed,
          difficulty: topic.difficulty,
        })),
      };
    }),
  }));

  const weeklyAttempts = input.attempts.filter(attempt => inRange(dateKeyInTimezone(attempt.submittedAt, input.timezone)));
  const correctAnswers = weeklyAttempts.reduce((total, attempt) => total + attempt.score, 0);
  const totalQuestions = weeklyAttempts.reduce((total, attempt) => total + attempt.totalQuestions, 0);
  const averageAccuracy = totalQuestions ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

  const attemptsByTopic = new Map<string, ReportQuizAttempt[]>();
  for (const attempt of input.recentAttempts) {
    const topicId = String(attempt.topicId);
    const topicAttempts = attemptsByTopic.get(topicId) ?? [];
    if (topicAttempts.length < 5) topicAttempts.push(attempt);
    attemptsByTopic.set(topicId, topicAttempts);
  }
  const weakTopics = [...attemptsByTopic.values()].flatMap(topicAttempts => {
    const summary = summarizeWeakTopic(topicAttempts);
    const latest = topicAttempts[0];
    if (!summary.isWeak || !latest) return [];
    return [{
      topicId: String(latest.topicId),
      topicName: latest.topicNameSnapshot,
      unitName: latest.unitNameSnapshot,
      subjectName: latest.subjectNameSnapshot,
      attempts: summary.attempts,
      averageAccuracy: summary.averageAccuracy,
    }];
  });

  const priorities = new Map<string, {
    topicId: string;
    topicName: string;
    unitName: string;
    subjectName: string;
    priority: 'high' | 'medium' | 'low';
    reason: string;
  }>();
  for (const weakTopic of weakTopics) {
    priorities.set(weakTopic.topicId, {
      ...weakTopic,
      priority: 'high',
      reason: `Recent quiz accuracy is ${weakTopic.averageAccuracy}% across ${weakTopic.attempts} attempts.`,
    });
  }
  const daysUntil = (date: Date) => Math.floor(
    (new Date(`${dateKeyInTimezone(date, input.timezone)}T12:00:00.000Z`).getTime()
      - new Date(`${input.today}T12:00:00.000Z`).getTime()) / 86_400_000,
  );
  const relevantExams = input.exams.filter(exam => {
    const days = daysUntil(exam.date);
    return days >= 0 && days <= 21;
  });
  const examSubjectIds = new Set(relevantExams.flatMap(exam => exam.subjectIds.map(String)));

  for (const subject of input.subjects) {
    for (const unit of subject.units ?? []) {
      for (const topic of unit.topics ?? []) {
        if (topic.completed) continue;
        const topicId = String(topic._id);
        const daysToExam = relevantExams
          .filter(exam => exam.subjectIds.some(subjectId => String(subjectId) === String(subject._id)))
          .map(exam => daysUntil(exam.date))
          .sort((a, b) => a - b)[0];
        const current = priorities.get(topicId);
        if (current) {
          if (daysToExam !== undefined && daysToExam <= 7) {
            current.reason += ` An examination is in ${daysToExam} day${daysToExam === 1 ? '' : 's'}.`;
          }
          continue;
        }
        const priority = daysToExam !== undefined && daysToExam <= 7
          ? 'high'
          : examSubjectIds.has(String(subject._id)) || subject.priority === 'high'
            ? 'medium'
            : 'low';
        priorities.set(topicId, {
          topicId,
          topicName: topic.title,
          unitName: unit.title,
          subjectName: subject.name,
          priority,
          reason: daysToExam !== undefined
            ? `Incomplete syllabus topic with an examination in ${daysToExam} day${daysToExam === 1 ? '' : 's'}.`
            : 'Incomplete syllabus topic.',
        });
      }
    }
  }
  const priorityRank = { high: 0, medium: 1, low: 2 };
  const nextWeekPriorities = [...priorities.values()]
    .sort((left, right) => priorityRank[left.priority] - priorityRank[right.priority])
    .slice(0, 10);

  return {
    weekStart: input.weekStart,
    weekEnd: input.weekEnd,
    plannedMinutes,
    actualMinutes,
    completedTasks,
    incompleteTasks,
    missedSessions,
    subjects,
    quizPerformance: {
      attempts: weeklyAttempts.length,
      correctAnswers,
      totalQuestions,
      averageAccuracy,
    },
    weakTopics,
    nextWeekPriorities,
  };
}
