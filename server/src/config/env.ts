import { isIP } from 'node:net';
import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().optional(),
  MONGODB_DNS_SERVERS: z.string().optional()
    .transform((value) => value?.split(',').map((server) => server.trim()).filter(Boolean))
    .pipe(z.array(z.string().refine((server) => isIP(server) > 0, 'Expected a valid IP address')).min(1).optional()),
  CLERK_SECRET_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  DEV_AUTH_BYPASS: z.enum(['true', 'false']).default('false'),
}).superRefine((config, context) => {
  if (config.NODE_ENV === 'production' && config.DEV_AUTH_BYPASS === 'true') {
    context.addIssue({
      code: 'custom',
      path: ['DEV_AUTH_BYPASS'],
      message: 'Development authentication bypass cannot be enabled in production',
    });
  }
});

export const env = envSchema.parse(process.env);
