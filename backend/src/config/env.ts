import { z } from 'zod';
import { buildDatabaseUrl, type DbSsl } from './database-url';

const bool = (def: boolean) =>
  z
    .enum(['true', 'false', '1', '0', ''])
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : v === 'true' || v === '1'));

const optStr = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === '' ? undefined : v.trim()));

const intIn = (def: number, min: number, max: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v.trim() === '' ? def : Number(v)))
    .pipe(z.number().int().min(min).max(max));

const rawSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: intIn(4000, 1, 65535),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  CORS_ORIGINS: optStr,
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: optStr,
  CSRF_SECRET: optStr,
  APP_TIMEZONE: z.string().default('Asia/Ho_Chi_Minh'),
  TRUST_PROXY: optStr,
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DATABASE_URL: optStr,
  DIRECT_URL: optStr,
  MIGRATE_DATABASE_URL: optStr,
  DB_HOST: optStr,
  DB_PORT: intIn(5432, 1, 65535),
  DB_NAME: optStr,
  DB_USER: optStr,
  DB_PASSWORD: z.string().optional(),
  DB_SSL: z.enum(['disable', 'require', 'verify-full']).default('disable'),
  DB_SSL_CA: optStr,
  DB_POOL_MAX: intIn(10, 1, 200),
  DB_POOL_TIMEOUT: intIn(10, 1, 300),
  DB_CONNECT_RETRIES: intIn(5, 1, 60),

  SMTP_HOST: optStr,
  SMTP_PORT: intIn(587, 1, 65535),
  SMTP_USER: optStr,
  SMTP_PASSWORD: z.string().optional(),
  SMTP_SECURE: bool(false),
  SMTP_FROM: z.string().default('Học Viện Bất Tử <no-reply@immortal-academy.local>'),

  // rate limit knobs (overridable so tests are not throttled)
  RL_LOGIN_MAX: intIn(10, 1, 100000),
  RL_LOGIN_WINDOW_MIN: intIn(15, 1, 1440),
  RL_REGISTER_MAX: intIn(5, 1, 100000),
  RL_FORGOT_MAX: intIn(5, 1, 100000),
  RL_USERNAME_MAX: intIn(60, 1, 100000),
  RL_GLOBAL_MAX: intIn(600, 1, 1000000),
  RL_ENABLED: bool(true)
});

export interface AppConfig {
  env: 'development' | 'test' | 'production';
  isProd: boolean;
  port: number;
  frontendUrl: string;
  corsOrigins: string[];
  cookieSameSite: 'lax' | 'strict' | 'none';
  cookieDomain?: string;
  cookieSecure: boolean;
  csrfSecret: string;
  timezone: string;
  trustProxy: boolean | number | string;
  logLevel: string;
  databaseUrl: string;
  migrateUrl: string;
  dbConnectRetries: number;
  smtp: { host?: string; port: number; user?: string; password?: string; secure: boolean; from: string };
  rateLimit: {
    enabled: boolean;
    loginMax: number;
    loginWindowMs: number;
    registerMax: number;
    forgotMax: number;
    usernameMax: number;
    globalMax: number;
  };
}

export class ConfigError extends Error {}

function parseTrustProxy(v: string | undefined): boolean | number | string {
  if (v === undefined) return false;
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^\d+$/.test(v)) return Number(v);
  return v; // e.g. "loopback, 10.0.0.0/8"
}

function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function loadConfig(source: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = rawSchema.safeParse(source);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new ConfigError(`Invalid environment configuration: ${msg}`);
  }
  const e = parsed.data;
  const isProd = e.NODE_ENV === 'production';
  const problems: string[] = [];

  let databaseUrl = e.DATABASE_URL;
  if (!databaseUrl) {
    if (e.DB_HOST && e.DB_NAME && e.DB_USER && e.DB_PASSWORD !== undefined) {
      databaseUrl = buildDatabaseUrl({
        host: e.DB_HOST,
        port: e.DB_PORT,
        name: e.DB_NAME,
        user: e.DB_USER,
        password: e.DB_PASSWORD,
        ssl: e.DB_SSL as DbSsl,
        sslCa: e.DB_SSL_CA,
        poolMax: e.DB_POOL_MAX,
        poolTimeoutSec: e.DB_POOL_TIMEOUT
      });
    } else {
      problems.push('Set DATABASE_URL or all of DB_HOST, DB_NAME, DB_USER, DB_PASSWORD');
    }
  }
  if (databaseUrl && !/^postgres(ql)?:\/\//.test(databaseUrl)) problems.push('DATABASE_URL must be a postgresql:// URL');

  let csrfSecret = e.CSRF_SECRET;
  if (!csrfSecret) {
    if (isProd) problems.push('CSRF_SECRET is required in production (>= 32 chars)');
    csrfSecret = 'dev-only-csrf-secret-change-me-0123456789abcdef';
  } else if (csrfSecret.length < 32) {
    problems.push('CSRF_SECRET must be at least 32 characters');
  }

  if (!isValidTimezone(e.APP_TIMEZONE)) problems.push(`APP_TIMEZONE "${e.APP_TIMEZONE}" is not a valid IANA timezone`);

  const corsOrigins = (e.CORS_ORIGINS ?? new URL(e.FRONTEND_URL).origin)
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  if (corsOrigins.includes('*')) problems.push('CORS_ORIGINS must not contain "*" (credentials are enabled)');
  if (isProd && !e.CORS_ORIGINS) problems.push('CORS_ORIGINS is required in production');

  if (problems.length) throw new ConfigError(`Invalid configuration: ${problems.join('; ')}`);

  const migrateUrl = e.DIRECT_URL ?? e.MIGRATE_DATABASE_URL ?? databaseUrl!;

  return {
    env: e.NODE_ENV,
    isProd,
    port: e.PORT,
    frontendUrl: e.FRONTEND_URL.replace(/\/$/, ''),
    corsOrigins,
    cookieSameSite: e.COOKIE_SAMESITE,
    cookieDomain: e.COOKIE_DOMAIN,
    cookieSecure: isProd || e.COOKIE_SAMESITE === 'none',
    csrfSecret: csrfSecret!,
    timezone: e.APP_TIMEZONE,
    trustProxy: parseTrustProxy(e.TRUST_PROXY),
    logLevel: e.LOG_LEVEL,
    databaseUrl: databaseUrl!,
    migrateUrl,
    dbConnectRetries: e.DB_CONNECT_RETRIES,
    smtp: { host: e.SMTP_HOST, port: e.SMTP_PORT, user: e.SMTP_USER, password: e.SMTP_PASSWORD, secure: e.SMTP_SECURE, from: e.SMTP_FROM },
    rateLimit: {
      enabled: e.RL_ENABLED,
      loginMax: e.RL_LOGIN_MAX,
      loginWindowMs: e.RL_LOGIN_WINDOW_MIN * 60_000,
      registerMax: e.RL_REGISTER_MAX,
      forgotMax: e.RL_FORGOT_MAX,
      usernameMax: e.RL_USERNAME_MAX,
      globalMax: e.RL_GLOBAL_MAX
    }
  };
}
