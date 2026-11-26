import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import type { Deps } from '../types';
import { E, AppError } from '../utils/errors';
import { burnVerify, hashPassword, verifyPassword } from '../utils/password';
import { randomToken, sha256Hex, csrfTokenFor } from '../utils/crypto';
import { createSession, deleteUserSessions } from './session.service';
import { buildProfile } from './profile.service';
import { resetEmail } from './mailer';
import type { RegisterInput } from '../validators/auth';
import { REALMS } from '../domain/realms';

export const RESET_TTL_MIN = 30;

export async function sessionPayload(deps: Deps, userId: string, sessionId: string, expiresAt: Date) {
  const profile = await buildProfile(deps.prisma, userId, deps.config.timezone);
  return {
    user: { id: userId, email: profile.email },
    profile,
    csrfToken: csrfTokenFor(deps.config.csrfSecret, sessionId),
    expiresAt: expiresAt.toISOString()
  };
}

function uniqueTargets(e: Prisma.PrismaClientKnownRequestError): string {
  const t = e.meta?.target;
  return (Array.isArray(t) ? t.join(',') : String(t ?? '')).toLowerCase();
}

export function mapUniqueViolation(e: unknown): AppError | null {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
    const t = uniqueTargets(e);
    if (t.includes('email')) return E.conflict('email_taken', 'email');
    if (t.includes('username')) return E.conflict('username_taken', 'username');
  }
  return null;
}

export async function register(deps: Deps, req: Request, res: Response, input: RegisterInput) {
  const existing = await deps.prisma.user.findMany({
    where: { OR: [{ email: { equals: input.email, mode: 'insensitive' } }, { username: { equals: input.username, mode: 'insensitive' } }] },
    select: { email: true, username: true }
  });
  const fields: Record<string, string> = {};
  if (existing.some((u) => u.email.toLowerCase() === input.email)) fields.email = E.conflict('email_taken', 'email').message;
  if (existing.some((u) => u.username.toLowerCase() === input.username)) fields.username = E.conflict('username_taken', 'username').message;
  if (fields.email) throw new AppError(409, 'email_taken', undefined, fields);
  if (fields.username) throw new AppError(409, 'username_taken', undefined, fields);

  const passwordHash = await hashPassword(input.password);
  let userId: string;
  try {
    userId = await deps.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          username: input.username,
          passwordHash,
          role: 'student',
          lastSignInAt: new Date(),
          profile: { create: { fullName: input.fullName } },
          cultivation: { create: { currentRealm: REALMS[0].slug } }
        }
      });
      await tx.activityLog.create({ data: { userId: user.id, kind: 'join', detail: 'Ghi danh vào học viện' } });
      if (deps.onRegisterTx) await deps.onRegisterTx(tx);
      return user.id;
    });
  } catch (e) {
    const mapped = mapUniqueViolation(e);
    if (mapped) throw mapped;
    throw e;
  }
  const session = await createSession(deps, req, res, userId, input.remember !== false);
  return sessionPayload(deps, userId, session.id, session.expiresAt);
}

export async function login(deps: Deps, req: Request, res: Response, input: { identifier: string; password: string; remember?: boolean }) {
  const id = input.identifier.trim().toLowerCase();
  const user = await deps.prisma.user.findFirst({
    where: id.includes('@') ? { email: { equals: id, mode: 'insensitive' } } : { username: { equals: id, mode: 'insensitive' } }
  });
  if (!user || user.status === 'deleted') {
    await burnVerify(input.password);
    throw E.invalidCredentials();
  }
  if (!(await verifyPassword(user.passwordHash, input.password))) throw E.invalidCredentials();
  if (user.status === 'suspended' || !user.isActive) throw new AppError(403, 'suspended');

  await deps.prisma.$transaction([
    deps.prisma.user.update({ where: { id: user.id }, data: { lastSignInAt: new Date() } }),
    deps.prisma.activityLog.create({ data: { userId: user.id, kind: 'login', detail: 'Khai mở tiên môn, trở về động phủ' } })
  ]);
  const session = await createSession(deps, req, res, user.id, !!input.remember);
  return sessionPayload(deps, user.id, session.id, session.expiresAt);
}

export async function usernameAvailable(deps: Deps, username: string) {
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return { valid: false, available: false };
  const found = await deps.prisma.user.findFirst({ where: { username: { equals: username, mode: 'insensitive' } }, select: { id: true } });
  return { valid: true, available: !found };
}

export async function forgotPassword(deps: Deps, email: string): Promise<void> {
  const user = await deps.prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' }, status: { not: 'deleted' } } });
  if (!user) return;
  const token = randomToken(32);
  await deps.prisma.$transaction([
    deps.prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    deps.prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256Hex(token), expiresAt: new Date(Date.now() + RESET_TTL_MIN * 60_000) }
    })
  ]);
  const link = `${deps.config.frontendUrl}/#/reset?token=${token}`;
  const mail = resetEmail(link, RESET_TTL_MIN);
  // Not awaited: response time must not reveal whether the address is registered.
  void deps.mailer.send({ to: user.email, ...mail }).catch((err) => deps.log.error({ err: String(err) }, 'failed to send reset email'));
}

export async function verifyResetToken(deps: Deps, token: string): Promise<boolean> {
  const row = await deps.prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256Hex(token) } });
  return !!row && !row.usedAt && row.expiresAt > new Date();
}

export async function resetPassword(deps: Deps, token: string, password: string): Promise<void> {
  const hash = sha256Hex(token);
  const row = await deps.prisma.passwordResetToken.findUnique({ where: { tokenHash: hash } });
  if (!row || row.usedAt) throw new AppError(400, 'invalid_token');
  if (row.expiresAt <= new Date()) throw new AppError(400, 'expired_token');
  const passwordHash = await hashPassword(password);
  await deps.prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
    if (claimed.count !== 1) throw new AppError(400, 'invalid_token');
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
    await tx.userSession.deleteMany({ where: { userId: row.userId } });
    await tx.passwordResetToken.deleteMany({ where: { userId: row.userId, usedAt: null } });
    await tx.activityLog.create({ data: { userId: row.userId, kind: 'security', detail: 'Mật ấn đã được hồi phục' } });
  });
}

export async function changePassword(deps: Deps, userId: string, sessionId: string, current: string, next: string): Promise<void> {
  const user = await deps.prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await verifyPassword(user.passwordHash, current))) throw E.invalidCredentials();
  const passwordHash = await hashPassword(next);
  await deps.prisma.$transaction([
    deps.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    deps.prisma.activityLog.create({ data: { userId, kind: 'security', detail: 'Đổi mật ấn thành công' } })
  ]);
  await deleteUserSessions(deps, userId, sessionId);
}
