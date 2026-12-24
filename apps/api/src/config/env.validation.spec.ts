import { validateEnv } from './env.validation.js';

const valid = {
  WEB_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://app:app@localhost:5433/agency',
  DIRECT_URL: 'postgresql://app:app@localhost:5433/agency',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  S3_REGION: 'us-east-1',
  S3_BUCKET: 'bucket',
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'secret',
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  MAIL_FROM: 'Agency <a@b.com>',
};

describe('validateEnv', () => {
  it('accepts a valid config and applies defaults and type conversion', () => {
    const env = validateEnv({ ...valid, S3_FORCE_PATH_STYLE: 'true', SMTP_USER: '' });
    expect(env.PORT).toBe(4000);
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.S3_FORCE_PATH_STYLE).toBe(true);
    expect(env.SMTP_USER).toBeUndefined();
  });

  it('lists every problem when the config is invalid', () => {
    expect(() =>
      validateEnv({ ...valid, JWT_ACCESS_SECRET: 'short', DATABASE_URL: undefined }),
    ).toThrow(/JWT_ACCESS_SECRET[\s\S]*DATABASE_URL|DATABASE_URL[\s\S]*JWT_ACCESS_SECRET/);
  });
});
