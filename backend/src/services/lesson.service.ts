import { Prisma, type PrismaClient } from '@prisma/client';
import { AppError, E } from '../utils/errors';
import { isUuid, lessonDTO } from './course.service';

const NOT_FOUND = 'Không tìm thấy công pháp này.';

export interface LessonInput {
  courseId?: string; title?: string; content?: string; lessonOrder?: number; slug?: string; han?: string;
  category?: string; minutes?: number; exp?: number; tier?: number; description?: string;
}

const isP2002 = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
const isP2003 = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003';
const slugTaken = () => new AppError(409, 'slug_taken', 'Mã công pháp này đã tồn tại.', { slug: 'Mã công pháp này đã tồn tại.' });

export async function listLessons(prisma: PrismaClient, isAdmin: boolean) {
  const rows = await prisma.lesson.findMany({
    where: isAdmin ? {} : { course: { status: 'published' } },
    orderBy: [{ course: { createdAt: 'asc' } }, { courseId: 'asc' }, { lessonOrder: 'asc' }, { slug: 'asc' }]
  });
  return rows.map(lessonDTO);
}

export async function getLesson(prisma: PrismaClient, id: string, isAdmin: boolean) {
  const l = await prisma.lesson.findFirst({ where: isUuid(id) ? { id } : { slug: id }, include: { course: { select: { status: true } } } });
  if (!l || (!isAdmin && l.course.status !== 'published')) throw E.notFound(NOT_FOUND);
  return lessonDTO(l);
}

const slugify = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 56);

async function nextSlug(prisma: PrismaClient, title: string): Promise<string> {
  const rows = await prisma.lesson.findMany({ where: { slug: { startsWith: 'l' } }, select: { slug: true } });
  let max = 0;
  for (const { slug } of rows) {
    const m = /^l(\d+)$/.exec(slug);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max > 0 || !slugify(title) ? `l${String(max + 1).padStart(2, '0')}` : slugify(title);
}

export async function createLesson(prisma: PrismaClient, input: LessonInput & { courseId: string; title: string }) {
  const { slug: given, ...rest } = input;
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = given ?? (await nextSlug(prisma, input.title));
    try {
      const course = await prisma.course.findUnique({ where: { id: input.courseId }, select: { id: true } });
      if (!course) throw E.validation({ courseId: 'Khóa học không tồn tại.' });
      let order = rest.lessonOrder;
      if (order === undefined) {
        const agg = await prisma.lesson.aggregate({ where: { courseId: input.courseId }, _max: { lessonOrder: true } });
        order = (agg._max.lessonOrder ?? 0) + 1;
      }
      return lessonDTO(await prisma.lesson.create({ data: { ...rest, lessonOrder: order, slug } }));
    } catch (e) {
      if (isP2002(e)) {
        if (given) throw slugTaken();
        continue; // auto-generated slug lost a race: recompute
      }
      if (isP2003(e)) throw E.validation({ courseId: 'Khóa học không tồn tại.' });
      throw e;
    }
  }
  throw slugTaken();
}

/** Changing `exp` does not retroactively change users' current_exp (documented in API.md). */
export async function updateLesson(prisma: PrismaClient, id: string, input: LessonInput) {
  const l = await prisma.lesson.findFirst({ where: isUuid(id) ? { id } : { slug: id }, select: { id: true } });
  if (!l) throw E.notFound(NOT_FOUND);
  try {
    return lessonDTO(await prisma.lesson.update({ where: { id: l.id }, data: input }));
  } catch (e) {
    if (isP2002(e)) throw slugTaken();
    if (isP2003(e)) throw E.validation({ courseId: 'Khóa học không tồn tại.' });
    throw e;
  }
}

/** Deleting a lesson cascades its learning_progress rows but does NOT change users' current_exp. */
export async function deleteLesson(prisma: PrismaClient, id: string) {
  const r = await prisma.lesson.deleteMany({ where: isUuid(id) ? { id } : { slug: id } });
  if (!r.count) throw E.notFound(NOT_FOUND);
}
