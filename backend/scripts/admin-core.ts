import { Prisma, type PrismaClient } from '@prisma/client';
import { checkPassword, hashPassword, PASSWORD_MAX } from '../src/utils/password';

/** An error whose message is safe to print (never contains secrets). */
export class CliError extends Error {}

export interface CreateAdminInput { email: string; username: string; fullName: string; password: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME = /^[a-z0-9_]{3,20}$/;

export async function createAdmin(prisma: PrismaClient, input: CreateAdminInput): Promise<{ id: string; email: string; username: string }> {
  const email = String(input.email ?? '').trim().toLowerCase();
  const username = String(input.username ?? '').trim().toLowerCase();
  const fullName = String(input.fullName ?? '').trim();
  if (!EMAIL.test(email) || email.length > 254) throw new CliError('Email is not valid.');
  if (!USERNAME.test(username)) throw new CliError('Username must match ^[a-z0-9_]{3,20}$.');
  if (fullName.length < 2 || fullName.length > 80) throw new CliError('Full name must be 2-80 characters.');
  const pw = String(input.password ?? '');
  if (pw.length > PASSWORD_MAX || !checkPassword(pw).valid) {
    throw new CliError('Password is too weak: use 8+ characters with upper and lower case letters and a digit, no 4+ repeated characters or common prefixes.');
  }

  const dupe = await prisma.user.findFirst({
    where: { OR: [{ email: { equals: email, mode: 'insensitive' } }, { username: { equals: username, mode: 'insensitive' } }] },
    select: { email: true }
  });
  if (dupe) throw new CliError(dupe.email.toLowerCase() === email ? 'A user with this email already exists.' : 'A user with this username already exists.');

  const passwordHash = await hashPassword(pw);
  try {
    return await prisma.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          email, username, passwordHash, role: 'administrator', emailVerified: true,
          profile: { create: { fullName } },
          cultivation: { create: {} }
        }
      });
      await tx.activityLog.create({ data: { userId: u.id, kind: 'admin', detail: 'Được bổ nhiệm làm trưởng lão quản trị' } });
      return { id: u.id, email: u.email, username: u.username };
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new CliError('A user with this email or username already exists.');
    throw e;
  }
}

export async function promoteAdmin(prisma: PrismaClient, emailInput: string): Promise<{ id: string; email: string; username: string; changed: boolean }> {
  const email = String(emailInput ?? '').trim().toLowerCase();
  if (!EMAIL.test(email)) throw new CliError('Email is not valid.');
  return prisma.$transaction(async (tx) => {
    const u = await tx.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
    if (!u) throw new CliError('No user with this email.');
    if (u.status === 'deleted') throw new CliError('This account is deleted; restore it first.');
    if (u.role === 'administrator') return { id: u.id, email: u.email, username: u.username, changed: false };
    await tx.user.update({ where: { id: u.id }, data: { role: 'administrator' } });
    await tx.activityLog.create({ data: { userId: u.id, kind: 'admin', detail: 'Trưởng lão đổi vai trò thành quản trị' } });
    return { id: u.id, email: u.email, username: u.username, changed: true };
  });
}
