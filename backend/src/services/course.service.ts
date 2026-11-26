import type { Course, Lesson, PrismaClient } from '@prisma/client';
import { E } from '../utils/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);

export interface LessonDTO {
  id: string; uuid: string; course_id: string; title: string; content: string; lesson_order: number;
  han: string; cat: string; minutes: number; exp: number; tier: number; desc: string;
}

export const lessonDTO = (l: Lesson): LessonDTO => ({
  id: l.slug, uuid: l.id, course_id: l.courseId, title: l.title, content: l.content, lesson_order: l.lessonOrder,
  han: l.han, cat: l.category, minutes: l.minutes, exp: l.exp, tier: l.tier, desc: l.description
});

export const lessonSummary = (l: Lesson) => ({
  id: l.slug, uuid: l.id, title: l.title, lesson_order: l.lessonOrder, han: l.han, cat: l.category,
  minutes: l.minutes, exp: l.exp, tier: l.tier, desc: l.description
});

const courseDTO = (c: Course, lessons: number) => ({
  id: c.id, title: c.title, description: c.description, thumbnail: c.thumbnail, status: c.status,
  lessons, lesson_count: lessons, created_at: c.createdAt.toISOString(), updated_at: c.updatedAt.toISOString()
});

export async function listCourses(prisma: PrismaClient, isAdmin: boolean) {
  const rows = await prisma.course.findMany({
    where: isAdmin ? {} : { status: 'published' },
    include: { _count: { select: { lessons: true } } },
    orderBy: { createdAt: 'asc' }
  });
  return rows.map((c) => courseDTO(c, c._count.lessons));
}

export async function getCourse(prisma: PrismaClient, id: string, isAdmin: boolean) {
  const c = isUuid(id)
    ? await prisma.course.findUnique({ where: { id }, include: { lessons: { orderBy: [{ lessonOrder: 'asc' }, { slug: 'asc' }] } } })
    : null;
  if (!c || (!isAdmin && c.status !== 'published')) throw E.notFound('Không tìm thấy khóa học này.');
  return { ...courseDTO(c, c.lessons.length), lessons: c.lessons.map(lessonSummary) };
}

export interface CourseInput { title?: string; description?: string; thumbnail?: string; status?: string }

export async function createCourse(prisma: PrismaClient, input: CourseInput & { title: string }) {
  const c = await prisma.course.create({ data: input });
  return courseDTO(c, 0);
}

export async function updateCourse(prisma: PrismaClient, id: string, input: CourseInput) {
  if (!isUuid(id)) throw E.notFound('Không tìm thấy khóa học này.');
  const exists = await prisma.course.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw E.notFound('Không tìm thấy khóa học này.');
  const c = await prisma.course.update({ where: { id }, data: input, include: { _count: { select: { lessons: true } } } });
  return courseDTO(c, c._count.lessons);
}

export async function deleteCourse(prisma: PrismaClient, id: string) {
  if (!isUuid(id)) throw E.notFound('Không tìm thấy khóa học này.');
  const r = await prisma.course.deleteMany({ where: { id } });
  if (!r.count) throw E.notFound('Không tìm thấy khóa học này.');
}
