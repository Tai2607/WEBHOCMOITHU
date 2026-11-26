import type { PrismaClient } from '@prisma/client';
import type { Deps } from '../types';
import { E } from '../utils/errors';
import { buildProfile } from './profile.service';
import { REALMS, expForStudy, realmForExp } from '../domain/realms';
import { dayKey, daysBetween, keyToDate, dateOnlyKey } from '../utils/dates';

type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function findLesson(db: Pick<PrismaClient, 'lesson'>, id: string) {
  const lesson = await db.lesson.findFirst({ where: UUID.test(id) ? { id } : { slug: id } });
  if (!lesson) throw E.notFound('Không tìm thấy công pháp này.');
  return lesson;
}

async function lockCultivation(tx: Tx, userId: string) {
  const rows = await tx.$queryRaw<{ current_exp: number; total_study_time: number; learning_streak: number; last_study_date: Date | null }[]>`
    SELECT current_exp, total_study_time, learning_streak, last_study_date
    FROM cultivation_progress WHERE user_id = ${userId}::uuid FOR UPDATE`;
  if (!rows.length) throw E.notFound('Không tìm thấy hồ sơ tu luyện.');
  return rows[0];
}

function streakFrom(prev: { last_study_date: Date | null; learning_streak: number }, today: string) {
  const last = prev.last_study_date ? dateOnlyKey(prev.last_study_date) : null;
  if (!last) return 1;
  const gap = daysBetween(last, today);
  if (gap === 0) return Math.max(1, prev.learning_streak);
  if (gap === 1) return prev.learning_streak + 1;
  return 1;
}

async function settle(tx: Tx, userId: string, exp: number) {
  const realm = realmForExp(exp);
  await tx.cultivationProgress.update({ where: { userId }, data: { currentExp: exp, currentRealm: realm.slug } });
  return realm;
}

export interface ProgressResult {
  profile: Awaited<ReturnType<typeof buildProfile>>;
  completed: boolean;
  breakthrough: (typeof REALMS)[number] | null;
  progress: { id: string; lesson_id: string; completion_status: boolean; progress_percentage: number; completed_at: string | null };
}

export async function setLessonProgress(
  deps: Deps,
  userId: string,
  input: { lessonId?: string; progressId?: string; completionStatus?: boolean; progressPercentage?: number }
): Promise<ProgressResult> {
  const { prisma, config } = deps;
  const lesson = input.lessonId ? await findLesson(prisma, input.lessonId) : null;

  const out = await prisma.$transaction(async (tx) => {
    const locked = await lockCultivation(tx, userId);
    const row = lesson
      ? await tx.learningProgress.findUnique({ where: { userId_lessonId: { userId, lessonId: lesson.id } } })
      : await tx.learningProgress.findUnique({ where: { id: input.progressId! } });
    if (!row && !lesson) throw E.notFound('Không tìm thấy tiến trình này.');
    if (row && row.userId !== userId) throw E.notFound('Không tìm thấy tiến trình này.');
    const targetLesson = lesson ?? (await tx.lesson.findUniqueOrThrow({ where: { id: row!.lessonId } }));

    const before = row?.completionStatus ?? false;
    const next = input.completionStatus === undefined ? !before : input.completionStatus;
    const pct = input.progressPercentage === undefined ? (next ? 100 : row?.progressPercentage ?? 0) : input.progressPercentage;
    if (next !== before) {
      if (next) {
        await tx.activityLog.create({ data: { userId, kind: 'lesson', detail: `Lĩnh ngộ ${targetLesson.title} · +${targetLesson.exp} tu vi` } });
      } else {
        await tx.activityLog.create({ data: { userId, kind: 'lesson', detail: `Thu hồi công pháp ${targetLesson.title}` } });
      }
    }
    const saved = row
      ? await tx.learningProgress.update({
          where: { id: row.id },
          data: { completionStatus: next, progressPercentage: pct, completedAt: next ? row.completedAt ?? new Date() : null }
        })
      : await tx.learningProgress.create({
          data: { userId, lessonId: targetLesson.id, completionStatus: next, progressPercentage: pct, completedAt: next ? new Date() : null }
        });

    const delta = next === before ? 0 : next ? targetLesson.exp : -targetLesson.exp;
    const newExp = Math.max(0, locked.current_exp + delta);
    const realm = await settle(tx, userId, newExp);
    const oldRealm = realmForExp(locked.current_exp);
    if (realm.id > oldRealm.id) {
      await tx.activityLog.create({ data: { userId, kind: 'realm', detail: `Đột phá! Đạt cảnh giới ${realm.name}` } });
    }
    return { saved, slug: targetLesson.slug, completed: next, breakthrough: realm.id > oldRealm.id ? realm : null };
  });

  return {
    profile: await buildProfile(prisma, userId, config.timezone),
    completed: out.completed,
    breakthrough: out.breakthrough,
    progress: {
      id: out.saved.id,
      lesson_id: out.slug,
      completion_status: out.saved.completionStatus,
      progress_percentage: out.saved.progressPercentage,
      completed_at: out.saved.completedAt ? out.saved.completedAt.toISOString() : null
    }
  };
}

export async function recordStudy(deps: Deps, userId: string, minutes: number) {
  const { prisma, config } = deps;
  const today = dayKey(new Date(), config.timezone);
  const gained = expForStudy(minutes);

  const out = await prisma.$transaction(async (tx) => {
    const locked = await lockCultivation(tx, userId);
    const streak = streakFrom(locked, today);
    const newExp = locked.current_exp + gained;
    const realm = await settle(tx, userId, newExp);

    await tx.cultivationProgress.update({
      where: { userId },
      data: {
        totalStudyTime: { increment: minutes },
        learningStreak: streak,
        lastStudyDate: keyToDate(today)
      }
    });
    await tx.studyLog.upsert({
      where: { userId_day: { userId, day: keyToDate(today) } },
      update: { minutes: { increment: minutes } },
      create: { userId, day: keyToDate(today), minutes }
    });
    await tx.activityLog.create({ data: { userId, kind: 'study', detail: `Bế quan ${fmtMinutes(minutes)} · +${gained} tu vi` } });
    const oldRealm = realmForExp(locked.current_exp);
    if (realm.id > oldRealm.id) {
      await tx.activityLog.create({ data: { userId, kind: 'realm', detail: `Đột phá! Đạt cảnh giới ${realm.name}` } });
    }
    return { breakthrough: realm.id > oldRealm.id ? realm : null };
  });

  return { profile: await buildProfile(prisma, userId, config.timezone), gained, breakthrough: out.breakthrough };
}

function fmtMinutes(m: number): string {
  const h = Math.floor(m / 60);
  return h ? `${h} giờ ${m % 60} phút` : `${m} phút`;
}

export async function listProgress(deps: Deps, userId: string) {
  const rows = await deps.prisma.learningProgress.findMany({ where: { userId }, include: { lesson: { select: { slug: true } } }, orderBy: { lesson: { lessonOrder: 'asc' } } });
  return rows.map((r) => ({
    id: r.id,
    lesson_id: r.lesson.slug,
    completion_status: r.completionStatus,
    progress_percentage: r.progressPercentage,
    completed_at: r.completedAt ? r.completedAt.toISOString() : null
  }));
}
