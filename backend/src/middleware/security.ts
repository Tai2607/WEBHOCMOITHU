import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import type { ZodError, ZodTypeAny } from 'zod';
import type { Deps } from '../types';
import { AppError, E, MSG } from '../utils/errors';
import { csrfTokenFor, safeEqual } from '../utils/crypto';
import { COOKIE_NAME, resolveSession } from '../services/session.service';
import { can, type Permission } from '../config/roles';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
const CSRF_EXEMPT = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/reset-token/verify'
]);

export const attachDeps = (deps: Deps): RequestHandler => (req, _res, next) => {
  req.deps = deps;
  next();
};

/** Reject cross-origin state-changing requests from browsers (Origin header is always sent on cross-origin POST). */
export const originGuard = (deps: Deps): RequestHandler => (req, _res, next) => {
  if (SAFE.has(req.method)) return next();
  const origin = req.get('origin');
  if (origin && !deps.config.corsOrigins.includes(origin.replace(/\/$/, ''))) return next(E.forbidden('csrf_failed'));
  next();
};

/** Loads the session (if any). Never rejects; use requireAuth for protected routes. */
export const loadSession = (deps: Deps): RequestHandler => async (req, _res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (typeof token === 'string' && token) req.auth = (await resolveSession(deps, token)) ?? undefined;
    next();
  } catch (e) {
    next(e);
  }
};

export const csrfGuard = (deps: Deps): RequestHandler => (req, _res, next) => {
  if (SAFE.has(req.method) || !req.auth || CSRF_EXEMPT.has(req.path)) return next();
  const sent = req.get('x-csrf-token');
  const expected = csrfTokenFor(deps.config.csrfSecret, req.auth.session.id);
  if (!sent || !safeEqual(sent, expected)) return next(E.forbidden('csrf_failed'));
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => (req.auth ? next() : next(E.unauthenticated()));

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.auth) return next(E.unauthenticated());
  if (req.auth.user.role !== 'administrator') return next(new AppError(403, 'forbidden', MSG.forbidden_admin));
  next();
};

export const requirePermission = (perm: Permission): RequestHandler => (req, _res, next) => {
  if (!req.auth) return next(E.unauthenticated());
  return can(req.auth.user.role, perm) ? next() : next(E.forbidden());
};

export function validate<T extends ZodTypeAny>(schema: T, source: 'body' | 'query' | 'params' = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req[source] ?? {});
    if (r.success) {
      (req as unknown as Record<string, unknown>)[`valid_${source}`] = r.data;
      return next();
    }
    next(zodToError(r.error));
  };
}

export function zodToError(err: ZodError): AppError {
  const fields: Record<string, string> = {};
  for (const i of err.issues) {
    const key = i.path.join('.') || '_';
    if (!fields[key]) fields[key] = i.code === 'unrecognized_keys' ? 'Trường này không được phép gửi lên.' : i.message;
  }
  const keys = Object.keys(fields);
  const first = keys.length ? fields[keys[0]] : MSG.validation_error;
  return new AppError(400, 'validation_error', first, fields);
}

export const parsed = <T>(req: Request, source: 'body' | 'query' | 'params' = 'body'): T =>
  (req as unknown as Record<string, unknown>)[`valid_${source}`] as T;

function limiter(deps: Deps, opts: { windowMs: number; max: number; key?: (req: Request) => string }) {
  if (!deps.config.rateLimit.enabled) return ((_req, _res, next) => next()) as RequestHandler;
  return rateLimit({
    windowMs: opts.windowMs,
    limit: opts.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => (opts.key ? opts.key(req as Request) : ipKeyGenerator(req.ip ?? '')),
    handler: (_req, _res, next) => next(new AppError(429, 'rate_limited'))
  });
}

const ipKey = (req: Request) => ipKeyGenerator(req.ip ?? '');
const bodyField = (req: Request, f: string) => String((req.body && (req.body as Record<string, unknown>)[f]) ?? '').trim().toLowerCase().slice(0, 254);

export function buildLimiters(deps: Deps) {
  const rl = deps.config.rateLimit;
  return {
    global: limiter(deps, { windowMs: 15 * 60_000, max: rl.globalMax }),
    login: limiter(deps, { windowMs: rl.loginWindowMs, max: rl.loginMax, key: (r) => `${ipKey(r)}|${bodyField(r, 'identifier')}` }),
    loginIp: limiter(deps, { windowMs: rl.loginWindowMs, max: rl.loginMax * 5 }),
    register: limiter(deps, { windowMs: 60 * 60_000, max: rl.registerMax }),
    forgot: limiter(deps, { windowMs: 60 * 60_000, max: rl.forgotMax }),
    forgotEmail: limiter(deps, { windowMs: 60 * 60_000, max: rl.forgotMax, key: (r) => `e|${bodyField(r, 'email')}` }),
    username: limiter(deps, { windowMs: 60_000, max: rl.usernameMax })
  };
}

