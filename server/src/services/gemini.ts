import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';

export const generatedSessionSchema = z.object({
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  durationMinutes: z.number().int().positive(),
  subjectId: z.string(),
  subjectNameSnapshot: z.string(),
  topic: z.string(),
  learningObjective: z.string(),
  priority: z.enum(['low', 'medium', 'high']),
  explanation: z.string(),
});

export const generatedPlanSchema = z.object({
  title: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  sessions: z.array(generatedSessionSchema).min(1),
});

export async function generateWithGemini(payload: unknown) {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: [{ role: 'user', parts: [{ text: `Create a balanced personalized study plan and return only valid JSON matching this TypeScript shape: {title:string,startDate:string,endDate:string,sessions:{date:string,startTime:string,endTime:string,durationMinutes:number,subjectId:string,subjectNameSnapshot:string,topic:string,learningObjective:string,priority:"low"|"medium"|"high",explanation:string}[]}. Input: ${JSON.stringify(payload)}` }] }],
  });
  const text = response.text?.replace(/```json|```/g, '').trim() || '{}';
  return generatedPlanSchema.parse(JSON.parse(text));
}
