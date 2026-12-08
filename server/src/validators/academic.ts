import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i).optional();

export const academicProfilePatchSchema = z.object({
  name: z.string().trim().max(120).optional(),
  educationLevel: z.string().trim().max(120).optional(),
  course: z.string().trim().max(160).optional(),
  institution: z.string().trim().max(160).optional(),
  branch: z.string().trim().max(120).optional(),
  academicYear: z.number().int().min(1).max(8).optional(),
  currentSemester: z.number().int().min(1).max(12).optional(),
  curriculum: z.string().trim().max(120).optional(),
  timezone: z.string().trim().max(100).optional(),
  availableDays: z.array(z.string().trim().min(1).max(20)).max(7).optional(),
  dailyStudyHours: z.number().min(0).max(24).optional(),
  preferredStudyTime: z.string().trim().max(40).optional(),
  academicGoals: z.string().trim().max(2000).optional(),
});

export const topicSchema = z.object({
  _id: objectIdSchema,
  title: z.string().trim().min(1).max(200),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  estimatedMinutes: z.number().int().min(1).max(1440).default(30),
  completed: z.boolean().default(false),
});

export const unitSchema = z.object({
  _id: objectIdSchema,
  title: z.string().trim().min(1).max(160),
  order: z.number().int().min(0),
  topics: z.array(topicSchema).max(200).default([]),
});

export const subjectSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional(),
  semesterNumber: z.number().int().min(1).max(12).default(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  preparationLevel: z.number().int().min(1).max(5),
  targetLevel: z.number().int().min(1).max(5).optional(),
  priority: z.enum(['low', 'medium', 'high']),
  targetWeeklyHours: z.number().min(0).max(168).optional(),
  topics: z.array(z.string().trim().min(1).max(200)).max(500).optional(),
  units: z.array(unitSchema).max(100).optional(),
  archived: z.boolean().optional(),
});
