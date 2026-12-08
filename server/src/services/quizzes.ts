import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';

export const generatedQuizSchema = z.object({
  questions: z.array(z.object({
    prompt: z.string().trim().min(1).max(1000),
    options: z.array(z.string().trim().min(1).max(500)).length(4),
    correctOption: z.number().int().min(0).max(3),
    explanation: z.string().trim().min(1).max(2000),
    difficulty: z.enum(['easy', 'medium', 'hard']),
  })).min(1).max(10),
});

export type QuizQuestionForScoring = {
  id: string;
  prompt: string;
  options: string[];
  correctOption: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
};

export type QuizAnswerInput = {
  questionId: string;
  selectedOption: number;
};

export function scoreQuiz(questions: QuizQuestionForScoring[], answers: QuizAnswerInput[]) {
  if (!questions.length) throw new Error('Quiz has no questions to score');
  if (answers.length !== questions.length) {
    throw new Error('Answer every question exactly once before submitting');
  }
  const answerByQuestion = new Map<string, number>();
  for (const answer of answers) {
    if (answerByQuestion.has(answer.questionId)) throw new Error('Duplicate question answer');
    answerByQuestion.set(answer.questionId, answer.selectedOption);
  }
  if (answers.some(answer => !questions.some(question => question.id === answer.questionId))) {
    throw new Error('Answer contains an unknown question');
  }
  if (questions.some(question => !answerByQuestion.has(question.id))) {
    throw new Error('A question answer is missing');
  }

  const results = questions.map(question => {
    const selectedOption = answerByQuestion.get(question.id)!;
    return {
      questionId: question.id,
      prompt: question.prompt,
      options: question.options,
      selectedOption,
      correctOption: question.correctOption,
      isCorrect: selectedOption === question.correctOption,
      explanation: question.explanation,
    };
  });
  const score = results.filter(answer => answer.isCorrect).length;
  return {
    score,
    totalQuestions: questions.length,
    accuracyPercent: Math.round((score / questions.length) * 100),
    answers: results,
  };
}

export async function generateQuizWithGemini(input: {
  subject: string;
  unit: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
}) {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured');
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: [{
      role: 'user',
      parts: [{
        text: `Create ${input.questionCount} accurate multiple-choice questions for an engineering student. Return only JSON with this shape: {"questions":[{"prompt":"...","options":["...","...","...","..."],"correctOption":0,"explanation":"...","difficulty":"easy|medium|hard"}]}. There must be exactly ${input.questionCount} questions and exactly four options per question. Do not include markdown. Subject: ${input.subject}. Unit: ${input.unit}. Topic: ${input.topic}. Requested difficulty: ${input.difficulty}.`,
      }],
    }],
  });
  const text = response.text?.replace(/```json|```/g, '').trim();
  if (!text) throw new Error('Gemini returned an empty quiz');
  const generated = generatedQuizSchema.parse(JSON.parse(text));
  if (generated.questions.length !== input.questionCount) {
    throw new Error(`Gemini returned ${generated.questions.length} questions; expected ${input.questionCount}`);
  }
  return generated.questions;
}

export function summarizeWeakTopic(attempts: Array<{ accuracyPercent: number }>) {
  const recentAttempts = attempts.slice(0, 5);
  const averageAccuracy = recentAttempts.length
    ? Math.round(recentAttempts.reduce((total, attempt) => total + attempt.accuracyPercent, 0) / recentAttempts.length)
    : 0;
  return {
    attempts: recentAttempts.length,
    averageAccuracy,
    isWeak: recentAttempts.length >= 2 && averageAccuracy < 65,
  };
}
