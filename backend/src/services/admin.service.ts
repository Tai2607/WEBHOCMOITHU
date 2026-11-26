import type { Prisma, PrismaClient } from '@prisma/client';
import type { Deps } from '../types';
import { AppError, E } from '../utils/errors';
import { REALMS, realmForExp } from '../domain/realms';
import { buildProfile, buildProfiles, type ProfileDTO } from './profile.service';
import type { Tx } from '../db/prisma';
import { toCsv, type Cell } from '../utils/csv';

export const REPORT_ROW_CAP = 50_000;
const DAY = 86_400_000;
const live: Prisma.UserWhereInput = { status: { not: 'deleted' } };

export const LOG = {
  toAdmin: 'Trưởng lão đổi vai trò thành quản trị',
  toStudent: 'Trưởng lão đổi vai trò thành học viên',
  suspended: 'Bị phong ấn tài khoản',
  unsuspended: 'Được giải phong ấn',
  deleted: 'Bị xóa khỏi học viện',
  restored: 'Được khôi phục từ hư vô'
} as const;

/* ---------------------------------------------------------------- statistics */

export async function statistics(prisma: PrismaClient) {
  const now = Date.now();
  const cult = { user: live };
  const [total, admins, suspended, students, newThisWeek, activeUsers, sums, activeStreaks, exps, done, lessons] = await Promise.all([
    prisma.user.count({ where: live }),
    prisma.user.count({ where: { ...live, role: 'administrator' } }),
    prisma.user.count({ where: { status: 'suspended' } }),
    prisma.user.count({ where: { ...live, role: 'student' } }),
    prisma.user.count({ where: { ...live, createdAt: { gte: new Date(now - 7 * DAY) } } }),
    prisma.user.count({ where: { ...live, lastSignInAt: { gte: new Date(now - 30 * DAY) } } }),
    prisma.cultivationProgress.aggregate({ where: cult, _sum: { totalStudyTime: true, currentExp: true } }),
    prisma.cultivationProgress.count({ where: { ...cult, learningStreak: { gte: 3 } } }),
    prisma.cultivationProgress.findMany({ where: cult, select: { currentExp: true } }),
    prisma.learningProgress.groupBy({ by: ['lessonId'], where: { completionStatus: true, user: live }, _count: { _all: true } }),
    prisma.lesson.findMany({ select: { id: true, slug: true } })
  ]);
  const byRealm: Record<string, number> = Object.fromEntries(REALMS.map((r) => [String(r.id), 0]));
  for (const c of exps) byRealm[String(realmForExp(c.currentExp).id)] += 1;
  const slugOf = new Map(lessons.map((l) => [l.id, l.slug]));
  const lessonCompletions: Record<string, number> = Object.fromEntries(lessons.map((l) => [l.slug, 0]));
  for (const g of done) {
    const slug = slugOf.get(g.lessonId);
    if (slug) lessonCompletions[slug] = g._count._all;
  }
  return {
    total, admins, suspended, newThisWeek,
    totalStudyMinutes: sums._sum.totalStudyTime ?? 0,
    totalExp: sums._sum.currentExp ?? 0,
    activeStreaks, activeUsers, students, byRealm, lessonCompletions
  };
}

export async function dashboard(deps: Deps) {
  const { prisma, config } = deps;
  const [stats, recent, total, published, completions, avg] = await Promise.all([
    statistics(prisma),
    prisma.user.findMany({ where: live, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true } }),
    prisma.course.count(),
    prisma.course.count({ where: { status: 'published' } }),
    prisma.learningProgress.count({ where: { completionStatus: true, user: live } }),
    prisma.learningProgress.aggregate({ where: { user: live }, _avg: { progressPercentage: true } })
  ]);
  const recentUsers = recent.length ? await buildProfiles(prisma, { id: { in: recent.map((u) => u.id) } }, config.timezone) : [];
  return {
    stats, recentUsers,
    courses: { total, published },
    progress: { completions, avgCompletionPct: Math.round(avg._avg.progressPercentage ?? 0) }
  };
}

/* ---------------------------------------------------------------- user list */

export interface UserQuery { q?: string; role?: string; status?: string; page?: number; pageSize?: number; sort?: string }

export async function listUsers(deps: Deps, query: UserQuery): Promise<ProfileDTO[] | { items: ProfileDTO[]; total: number; page: number; pageSize: number }> {
  const { prisma, config } = deps;
  const where: Prisma.UserWhereInput = { ...live };
  if (query.role) where.role = query.role;
  if (query.status) where.status = query.status;
  if (query.q) {
    const contains = { contains: query.q, mode: 'insensitive' as const };
    where.OR = [{ email: contains }, { username: contains }, { profile: { is: { fullName: contains } } }];
  }
  const orderBy: Prisma.UserOrderByWithRelationInput[] =
    query.sort === 'oldest' ? [{ createdAt: 'asc' }]
    : query.sort === 'name' ? [{ profile: { fullName: 'asc' } }, { id: 'asc' }]
    : query.sort === 'exp' ? [{ cultivation: { currentExp: 'desc' } }, { id: 'asc' }]
    : [{ createdAt: 'desc' }, { id: 'asc' }];

  if (!query.page) {
    const all = await buildProfiles(prisma, where, config.timezone);
    return query.sort && query.sort !== 'newest' ? orderLike(all, await prisma.user.findMany({ where, orderBy, select: { id: true } })) : all;
  }
  const pageSize = query.pageSize ?? 20;
  const [total, ids] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy, skip: (query.page - 1) * pageSize, take: pageSize, select: { id: true } })
  ]);
  const items = ids.length ? orderLike(await buildProfiles(prisma, { id: { in: ids.map((u) => u.id) } }, config.timezone), ids) : [];
  return { items, total, page: query.page, pageSize };
}

function orderLike(profiles: ProfileDTO[], order: { id: string }[]): ProfileDTO[] {
  const by = new Map(profiles.map((p) => [p.user_id, p]));
  return order.map((o) => by.get(o.id)).filter((p): p is ProfileDTO => !!p);
}

/* ---------------------------------------------------------------- mutations */

/** Lock every active administrator row in a stable order so concurrent admin changes serialise. */
async function lockAdmins(tx: Tx): Promise<Set<string>> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id::text AS id FROM users WHERE role = 'administrator' AND status = 'active' ORDER BY id FOR UPDATE`;
  return new Set(rows.map((r) => r.id));
}

const log = (tx: Tx, userId: string, detail: string) => tx.activityLog.create({ data: { userId, kind: 'admin', detail } });

export async function changeRole(deps: Deps, actorId: string, targetId: string, role: 'student' | 'administrator'): Promise<ProfileDTO> {
  const { prisma, config } = deps;
  await prisma.$transaction(async (tx) => {
    const admins = await lockAdmins(tx);
    if (!admins.has(actorId)) throw E.forbidden('forbidden');
    const target = await tx.user.findUnique({ where: { id: targetId } });
    if (!target || target.status === 'deleted') throw E.notFound('Không tìm thấy đệ tử này.');
    if (target.role === role) return;
    if (role === 'student') {
      if (targetId === actorId) throw new AppError(400, 'self_demote');
      if (admins.has(targetId) && admins.size <= 1) throw new AppError(409, 'last_admin');
    }
    await tx.user.update({ where: { id: targetId }, data: { role } });
    await log(tx, targetId, role === 'administrator' ? LOG.toAdmin : LOG.toStudent);
  });
  return buildProfile(prisma, targetId, config.timezone);
}

type Bulk = 'suspend' | 'unsuspend' | 'delete' | 'restore';

async function bulkChange(deps: Deps, actorId: string, ids: string[], op: Bulk): Promise<string[]> {
  const unique = [...new Set(ids)].filter((id) => id !== actorId);
  if (!unique.length) return [];
  return deps.prisma.$transaction(async (tx) => {
    const admins = await lockAdmins(tx);
    if (!admins.has(actorId)) throw E.forbidden('forbidden');
    const targets = await tx.user.findMany({ where: { id: { in: unique } }, orderBy: { id: 'asc' } });
    const changed: string[] = [];
    let remaining = admins.size;
    for (const t of targets) {
      const eligible =
        op === 'suspend' ? t.status === 'active'
        : op === 'unsuspend' ? t.status === 'suspended'
        : op === 'delete' ? t.status !== 'deleted'
        : t.status === 'deleted';
      if (!eligible) continue;
      const removesAdmin = (op === 'suspend' || op === 'delete') && admins.has(t.id);
      if (removesAdmin) {
        if (remaining <= 1) continue; // never remove the last active administrator
        remaining -= 1;
      }
      const data: Prisma.UserUpdateInput =
        op === 'suspend' ? { status: 'suspended', isActive: false }
        : op === 'delete' ? { status: 'deleted', isActive: false, deletedAt: new Date() }
        : { status: 'active', isActive: true, deletedAt: null };
      await tx.user.update({ where: { id: t.id }, data });
      if (op === 'suspend' || op === 'delete') await tx.userSession.deleteMany({ where: { userId: t.id } });
      await log(tx, t.id, { suspend: LOG.suspended, unsuspend: LOG.unsuspended, delete: LOG.deleted, restore: LOG.restored }[op]);
      changed.push(t.id);
    }
    return changed;
  });
}

async function profilesOf(deps: Deps, ids: string[]): Promise<ProfileDTO[]> {
  return ids.length ? buildProfiles(deps.prisma, { id: { in: ids } }, deps.config.timezone) : [];
}

export async function setStatus(deps: Deps, actorId: string, ids: string[], status: 'active' | 'suspended') {
  return profilesOf(deps, await bulkChange(deps, actorId, ids, status === 'suspended' ? 'suspend' : 'unsuspend'));
}
export const softDelete = (deps: Deps, actorId: string, ids: string[]) => bulkChange(deps, actorId, ids, 'delete');
export async function restore(deps: Deps, actorId: string, ids: string[]) {
  return profilesOf(deps, await bulkChange(deps, actorId, ids, 'restore'));
}

/* ---------------------------------------------------------------- reports */

export type ReportType = 'users' | 'progress' | 'courses';
export interface Report { headers: string[]; rows: Cell[][]; objects: Record<string, Cell>[] }

export async function buildReport(prisma: PrismaClient, type: ReportType): Promise<Report> {
  let headers: string[];
  let rows: Cell[][];
  if (type === 'users') {
    headers = ['id', 'full_name', 'username', 'email', 'role', 'status', 'created_at', 'last_sign_in_at', 'realm', 'exp', 'study_minutes', 'streak'];
    const users = await prisma.user.findMany({
      where: live, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], take: REPORT_ROW_CAP,
      select: { id: true, username: true, email: true, role: true, status: true, createdAt: true, lastSignInAt: true, profile: { select: { fullName: true } }, cultivation: { select: { currentExp: true, totalStudyTime: true, learningStreak: true } } }
    });
    rows = users.map((u) => [u.id, u.profile?.fullName ?? '', u.username, u.email, u.role, u.status, u.createdAt, u.lastSignInAt, realmForExp(u.cultivation?.currentExp ?? 0).name, u.cultivation?.currentExp ?? 0, u.cultivation?.totalStudyTime ?? 0, u.cultivation?.learningStreak ?? 0]);
  } else if (type === 'progress') {
    headers = ['user_email', 'lesson_slug', 'lesson_title', 'completed', 'percentage', 'completed_at'];
    const p = await prisma.learningProgress.findMany({
      where: { user: live }, orderBy: [{ userId: 'asc' }, { lessonId: 'asc' }], take: REPORT_ROW_CAP,
      select: { completionStatus: true, progressPercentage: true, completedAt: true, user: { select: { email: true } }, lesson: { select: { slug: true, title: true } } }
    });
    rows = p.map((r) => [r.user.email, r.lesson.slug, r.lesson.title, r.completionStatus, r.progressPercentage, r.completedAt]);
  } else {
    headers = ['title', 'status', 'lessons', 'completions'];
    const courses = await prisma.course.findMany({ orderBy: { createdAt: 'asc' }, take: REPORT_ROW_CAP, include: { _count: { select: { lessons: true } } } });
    const done = await prisma.learningProgress.groupBy({ by: ['lessonId'], where: { completionStatus: true, user: live }, _count: { _all: true } });
    const lessons = await prisma.lesson.findMany({ select: { id: true, courseId: true } });
    const courseOf = new Map(lessons.map((l) => [l.id, l.courseId]));
    const per = new Map<string, number>();
    for (const g of done) {
      const c = courseOf.get(g.lessonId);
      if (c) per.set(c, (per.get(c) ?? 0) + g._count._all);
    }
    rows = courses.map((c) => [c.title, c.status, c._count.lessons, per.get(c.id) ?? 0]);
  }
  const objects = rows.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] instanceof Date ? (r[i] as Date).toISOString() : r[i] ?? null])));
  return { headers, rows, objects };
}

export const reportCsv = (r: Report) => toCsv(r.headers, r.rows);
