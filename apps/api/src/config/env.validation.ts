import { z } from 'zod';

/** Treat an empty string (`KEY=` in a .env file) as "not set". */
const optionalString = z
  .string()
  .optional()
  .transform((value) => (value === '' ? undefined : value));

const booleanFromString = z.enum(['true', 'false']).transform((value) => value === 'true');

/**
 * Every environment variable the API reads, with its type.
 * Validated once at start-up: a missing or invalid value stops the app with a
 * clear message instead of failing later in the middle of a request.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  WEB_URL: z.url(),

  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),

  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ENDPOINT: optionalString,
  S3_FORCE_PATH_STYLE: booleanFromString.default(false),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),

  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive(),
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  MAIL_FROM: z.string().min(1),

  // Not needed until billing (M6), so optional for now
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,
  STRIPE_PRO_PRICE_ID: optionalString,

  SCHEDULER_SERVICE_ACCOUNT: optionalString,
  DEMO_ENABLED: booleanFromString.default(false),
});

export type Env = z.infer<typeof envSchema>;

/** Used by ConfigModule's `validate` option. */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${problems}`);
  }
  return result.data;
}
