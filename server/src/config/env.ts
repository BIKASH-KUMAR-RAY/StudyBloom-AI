import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().optional(),
  CLERK_SECRET_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  DEV_AUTH_BYPASS: z.enum(['true', 'false']).default('false'),
});

export const env = envSchema.parse(process.env);
