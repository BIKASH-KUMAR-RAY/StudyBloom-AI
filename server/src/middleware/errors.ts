import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(public status: number, message: string, public code = 'APP_ERROR') {
    super(message);
  }
}

export function notFound(req: Request, res: Response) {
  res.status(404).json({ success: false, message: 'Route not found', error: { code: 'NOT_FOUND' } });
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  void next;
  if (err instanceof ZodError) {
    return res.status(400).json({ success: false, message: 'Invalid request', error: { code: 'VALIDATION_ERROR', details: err.issues } });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, message: err.message, error: { code: err.code } });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: 'Something went wrong', error: { code: 'INTERNAL_ERROR' } });
}
