import type { NextFunction, Request, Response } from 'express';
import { clerkMiddleware, getAuth } from '@clerk/express';
import { env } from '../config/env.js';

export const clerkAuth = clerkMiddleware();

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const developmentAuthEnabled = env.NODE_ENV !== 'production'
    && (env.DEV_AUTH_BYPASS === 'true' || !env.CLERK_SECRET_KEY);
  if (env.NODE_ENV === 'test' || developmentAuthEnabled) {
    res.locals.userId = req.header('x-dev-user-id') || 'dev-user';
    return next();
  }
  const { userId } = getAuth(req);
  if (!userId) {
    return res.status(401).json({ success: false, message: 'Authentication required', error: { code: 'UNAUTHORIZED' } });
  }
  res.locals.userId = userId;
  return next();
}
