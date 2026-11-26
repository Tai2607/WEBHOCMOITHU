import type { PrismaClient } from '@prisma/client';
import { dateOnlyKey, dayKey, addDays } from '../utils/dates';
import { realmForExp } from '../domain/realms';
import { E } from '../utils/errors';

type Client = Pick<PrismaClient, 'user' | 'learningProgress' | 'studyLog'>;

export interface ProfileDTO {
  user_id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url: string;
  biography: string;
  role: string;
  status: string;
  email_verified: boolean;
  current_realm: number;
  current_exp: number;
  total_study_time: number;
  learning_streak: number;
  last_study_date: string | null;
  lessons: string[];
  study_log: Record<string, number>;
  created_at: string;
  last_sign_in_at: string | null;
}

const LOG_DAYS = 90;

export async function buildProfile(db: Client, userId: string, timezone: string): Promise<ProfileDTO> {
  const u = await db.user.findUnique({ where: { id: userId }, include: { profile: true, cultivation: true } });
  if (!u) throw E.notFound();
  const since = addDays(dayKey(new Date(), timezone), -LOG_DAYS);
  const [done, logs] = await Promise.all([
    db.learningProgress.findMany({ where: { userId, completionStatus: true }, select: { lesson: { select: { slug: true } } } }),
    db.studyLog.findMany({ where: { userId, day: { gte: new Date(`${since}T00:00:00Z`) } }, orderBy: { day: 'asc' } })
  ]);
  const c = u.cultivation;
  const exp = c?.currentExp ?? 0;
  const study_log: Record<string, number> = {};
  for (const l of logs) study_log[l.day.toISOString().slice(0, 10)] = l.minutes;
  return {
    user_id: u.id,
    email: u.email,
    username: u.username,
    full_name: u.profile?.fullName ?? '',
    avatar_url: u.profile?.avatarUrl ?? '',
    biography: u.profile?.biography ?? '',
    role: u.role,
    status: u.status,
    email_verified: u.emailVerified,
    current_realm: realmForExp(exp).id,
    current_exp: exp,
    total_study_time: c?.totalStudyTime ?? 0,
    learning_streak: c?.learningStreak ?? 0,
    last_study_date: dateOnlyKey(c?.lastStudyDate),
    lessons: done.map((d) => d.lesson.slug),
    study_log,
    created_at: u.createdAt.toISOString(),
    last_sign_in_at: u.lastSignInAt ? u.lastSignInAt.toISOString() : null
  };
}

/** Lightweight DTO for admin lists (no per-user queries): completed-lesson slugs and study log are supplied in bulk. */
export async function buildProfiles(prisma: PrismaClient, where: object, timezone: string): Promise<ProfileDTO[]> {
  const users = await prisma.user.findMany({ where, include: { profile: true, cultivation: true }, orderBy: { createdAt: 'desc' } });
  if (!users.length) return [];
  const ids = users.map((u) => u.id);
  const since = addDays(dayKey(new Date(), timezone), -LOG_DAYS);
  const [done, logs] = await Promise.all([
    prisma.learningProgress.findMany({ where: { userId: { in: ids }, completionStatus: true }, select: { userId: true, lesson: { select: { slug: true } } } }),
    prisma.studyLog.findMany({ where: { userId: { in: ids }, day: { gte: new Date(`${since}T00:00:00Z`) } } })
  ]);
  const lessonsBy = new Map<string, string[]>();
  for (const d of done) (lessonsBy.get(d.userId) ?? lessonsBy.set(d.userId, []).get(d.userId)!).push(d.lesson.slug);
  const logBy = new Map<string, Record<string, number>>();
  for (const l of logs) {
    const m = logBy.get(l.userId) ?? logBy.set(l.userId, {}).get(l.userId)!;
    m[l.day.toISOString().slice(0, 10)] = l.minutes;
  }
  return users.map((u) => {
    const c = u.cultivation;
    const exp = c?.currentExp ?? 0;
    return {
      user_id: u.id,
      email: u.email,
      username: u.username,
      full_name: u.profile?.fullName ?? '',
      avatar_url: u.profile?.avatarUrl ?? '',
      biography: u.profile?.biography ?? '',
      role: u.role,
      status: u.status,
      email_verified: u.emailVerified,
      current_realm: realmForExp(exp).id,
      current_exp: exp,
      total_study_time: c?.totalStudyTime ?? 0,
      learning_streak: c?.learningStreak ?? 0,
      last_study_date: dateOnlyKey(c?.lastStudyDate),
      lessons: lessonsBy.get(u.id) ?? [],
      study_log: logBy.get(u.id) ?? {},
      created_at: u.createdAt.toISOString(),
      last_sign_in_at: u.lastSignInAt ? u.lastSignInAt.toISOString() : null
    };
  });
}
