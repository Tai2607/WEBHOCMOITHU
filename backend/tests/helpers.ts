import { Client } from 'pg';
import pino from 'pino';
import request from 'supertest';
import type { Express } from 'express';
import type { PrismaClient } from '@prisma/client';
import { loadConfig, type AppConfig } from '../src/config/env';
import { createPrisma } from '../src/db/prisma';
import { createApp } from '../src/app';
import type { Deps } from '../src/types';
import type { MailMessage, Mailer } from '../src/services/mailer';
import { seedCatalog } from '../prisma/seed';
import { testUrls } from './test-env';

export const ORIGIN = 'http://localhost:5173';
export const STRONG = 'TuTien@2026x';

export interface TestCtx {
  app: Express;
  prisma: PrismaClient;
  deps: Deps;
  config: AppConfig;
  mails: MailMessage[];
  close: () => Promise<void>;
}

export function makeConfig(over: Record<string, string> = {}): AppConfig {
  const t = testUrls();
  return loadConfig({
    NODE_ENV: 'test',
    DATABASE_URL: t.app,
    DIRECT_URL: t.owner,
    FRONTEND_URL: ORIGIN,
    CORS_ORIGINS: ORIGIN,
    CSRF_SECRET: 'test-csrf-secret-test-csrf-secret-0123456789',
    LOG_LEVEL: 'silent',
    RL_LOGIN_MAX: '1000',
    RL_REGISTER_MAX: '1000',
    RL_FORGOT_MAX: '1000',
    RL_USERNAME_MAX: '1000',
    RL_GLOBAL_MAX: '100000',
    ...over
  } as NodeJS.ProcessEnv);
}

export async function createCtx(over: Record<string, string> = {}, hooks: Partial<Deps> = {}): Promise<TestCtx> {
  const config = makeConfig(over);
  const prisma = createPrisma(config.databaseUrl);
  const mails: MailMessage[] = [];
  const mailer: Mailer = { send: async (m) => void mails.push(m) };
  const deps: Deps = { config, prisma, mailer, log: pino({ level: 'silent' }), ...hooks };
  const app = createApp(deps);
  return { app, prisma, deps, config, mails, close: () => prisma.$disconnect() };
}

/** Wipe all data as the table owner (the restricted app role cannot TRUNCATE), then reseed the catalog. */
export async function resetDb(prisma: PrismaClient): Promise<void> {
  const owner = new Client({ connectionString: testUrls().owner });
  await owner.connect();
  await owner.query('TRUNCATE users, courses RESTART IDENTITY CASCADE');
  await owner.end();
  await seedCatalog(prisma);
}

export interface Session {
  cookie: string;
  csrf: string;
  profile: Record<string, any>;
}

let counter = 0;
export function uniq(prefix = 'tu'): { username: string; email: string; fullName: string } {
  counter += 1;
  const n = `${Date.now().toString(36)}${counter}`.slice(-9);
  return { username: `${prefix}_${n}`, email: `${prefix}.${n}@example.com`, fullName: `Tu Si ${n}` };
}

export function cookieOf(res: request.Response): string {
  const raw = (res.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
  const c = raw.find((x) => x.startsWith('ia_session='));
  return c ? c.split(';')[0] : '';
}

export async function register(app: Express, over: Record<string, unknown> = {}): Promise<Session & { creds: any }> {
  const u = uniq();
  const body = { ...u, password: STRONG, confirmPassword: STRONG, acceptTerms: true, remember: true, ...over };
  const res = await request(app).post('/api/auth/register').set('Origin', ORIGIN).send(body);
  if (res.status !== 201) throw new Error(`register failed ${res.status}: ${JSON.stringify(res.body)}`);
  return { cookie: cookieOf(res), csrf: res.body.data.csrfToken, profile: res.body.data.profile, creds: body };
}

export async function login(app: Express, identifier: string, password = STRONG, remember = true): Promise<Session> {
  const res = await request(app).post('/api/auth/login').set('Origin', ORIGIN).send({ identifier, password, remember });
  if (res.status !== 200) throw new Error(`login failed ${res.status}: ${JSON.stringify(res.body)}`);
  return { cookie: cookieOf(res), csrf: res.body.data.csrfToken, profile: res.body.data.profile };
}

/** Authenticated request builder with cookie, CSRF and Origin set. */
export function as(app: Express, s: Session) {
  const wrap = (m: 'get' | 'post' | 'put' | 'delete') => (url: string) => {
    const r = request(app)[m](url).set('Cookie', s.cookie).set('Origin', ORIGIN);
    return m === 'get' ? r : r.set('X-CSRF-Token', s.csrf);
  };
  return { get: wrap('get'), post: wrap('post'), put: wrap('put'), del: wrap('delete') };
}

/** Test-only admin bootstrap: promotes directly in the DB, the same thing the CLI does. */
export async function makeAdmin(ctx: TestCtx): Promise<Session & { creds: any }> {
  const s = await register(ctx.app);
  await ctx.prisma.user.update({ where: { id: s.profile.user_id }, data: { role: 'administrator' } });
  const again = await login(ctx.app, s.creds.email);
  return { ...again, creds: s.creds };
}
