import type { Request, Response, CookieOptions } from 'express';
import type { User, UserSession } from '@prisma/client';
import type { Deps } from '../types';
import { randomToken, sha256Hex } from '../utils/crypto';

export const COOKIE_NAME = 'ia_session';
const REMEMBER_TTL = 30 * 86_400_000;
const SHORT_TTL = 12 * 3_600_000;
const ABSOLUTE_CAP = 90 * 86_400_000;
const SLIDE_EVERY = 5 * 60_000;

export function cookieOptions(deps: Deps, persistentMs?: number): CookieOptions {
  const { config } = deps;
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    path: '/',
    domain: config.cookieDomain,
    ...(persistentMs ? { maxAge: persistentMs } : {})
  };
}

export async function createSession(deps: Deps, req: Request, res: Response, userId: string, remember: boolean) {
  const token = randomToken(32);
  const now = Date.now();
  const ttl = remember ? REMEMBER_TTL : SHORT_TTL;
  const session = await deps.prisma.userSession.create({
    data: {
      userId,
      tokenHash: sha256Hex(token),
      remember,
      expiresAt: new Date(now + ttl),
      absoluteExpiresAt: new Date(now + ABSOLUTE_CAP),
      userAgent: (req.get('user-agent') ?? '').slice(0, 255) || null,
      ip: (req.ip ?? '').slice(0, 64) || null
    }
  });
  res.cookie(COOKIE_NAME, token, cookieOptions(deps, remember ? ttl : undefined));
  void deps.prisma.userSession.deleteMany({ where: { expiresAt: { lt: new Date() } } }).catch(() => undefined);
  return session;
}

export function clearSessionCookie(deps: Deps, res: Response): void {
  res.clearCookie(COOKIE_NAME, cookieOptions(deps));
}

export async function resolveSession(deps: Deps, token: string): Promise<{ user: User; session: UserSession } | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const now = new Date();
  const session = await deps.prisma.userSession.findUnique({ where: { tokenHash: sha256Hex(token) }, include: { user: true } });
  if (!session) return null;
  const { user, ...row } = session;
  if (row.expiresAt <= now || row.absoluteExpiresAt <= now) {
    await deps.prisma.userSession.deleteMany({ where: { id: row.id } });
    return null;
  }
  if (!user.isActive || user.status !== 'active') return null;

  if (now.getTime() - row.lastUsedAt.getTime() > SLIDE_EVERY) {
    const ttl = row.remember ? REMEMBER_TTL : SHORT_TTL;
    const expiresAt = new Date(Math.min(now.getTime() + ttl, row.absoluteExpiresAt.getTime()));
    const updated = await deps.prisma.userSession.update({ where: { id: row.id }, data: { lastUsedAt: now, expiresAt } });
    return { user, session: updated };
  }
  return { user, session: row };
}

export const deleteSession = (deps: Deps, sessionId: string) => deps.prisma.userSession.deleteMany({ where: { id: sessionId } });

export const deleteUserSessions = (deps: Deps, userId: string, exceptSessionId?: string) =>
  deps.prisma.userSession.deleteMany({ where: { userId, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) } });
