import { addDays, format, parseISO } from 'date-fns';
import { generatedPlanSchema } from './gemini.js';
import { z } from 'zod';

export function createFallbackPlan(payload: {
  subjects: Array<{ _id: unknown; name: string; difficulty: string; priority: string; topics?: string[] }>;
  dailyStudyHours: number;
  availableDays: string[];
  preferredStudyTime: string;
  startDate?: string;
}) {
  const start = payload.startDate ? parseISO(payload.startDate) : new Date();
  const sessions: Array<z.infer<typeof generatedPlanSchema.shape.sessions.element>> = [];
  const subjects = [...payload.subjects].sort((a, b) => {
    const rank: Record<string, number> = { high: 0, medium: 1, low: 2 };
    return (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2);
  });
  if (!subjects.length) throw new Error('Add at least one subject before generating a plan');

  const dayCount = 7;
  const minutes = Math.min(payload.dailyStudyHours * 60, 240);
  const preferred = payload.preferredStudyTime === 'evening' ? '18:00' : payload.preferredStudyTime === 'afternoon' ? '14:00' : '09:00';

  for (let i = 0; i < dayCount; i++) {
    const date = addDays(start, i);
    const dayName = format(date, 'EEEE');
    if (payload.availableDays.length && !payload.availableDays.includes(dayName)) continue;
    const subject = subjects[i % subjects.length]!;
    const startTime = preferred;
    const startMinutes = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3));
    const duration = Math.min(60, Math.max(30, minutes));
    const endMinutes = startMinutes + duration;
    sessions.push({
      date: format(date, 'yyyy-MM-dd'),
      startTime,
      endTime: `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`,
      durationMinutes: duration,
      subjectId: String(subject._id),
      subjectNameSnapshot: subject.name,
      topic: subject.topics?.[i % Math.max(subject.topics.length, 1)] || 'Focused review',
      learningObjective: `Practice and understand key concepts in ${subject.name}`,
      priority: subject.priority as 'low' | 'medium' | 'high',
      explanation: 'Scheduled deterministically to distribute available study time across your subjects.',
    });
  }
  const lastSession = sessions.at(-1);
  const end = lastSession ? parseISO(lastSession.date) : start;
  return generatedPlanSchema.parse({
    title: 'One-week balanced study plan',
    startDate: format(start, 'yyyy-MM-dd'),
    endDate: format(end, 'yyyy-MM-dd'),
    sessions,
  });
}
