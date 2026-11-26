import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../types';
import { parsed, requireAuth, requirePermission, validate } from '../middleware/security';
import { createLesson, deleteLesson, getLesson, listLessons, updateLesson, type LessonInput } from '../services/lesson.service';

const fields = {
  title: z.string().trim().min(1, 'Tên công pháp không được để trống.').max(200, 'Tên công pháp tối đa 200 ký tự.'),
  // The global JSON body limit is 32kb, so ~30k chars is the practical ceiling for content.
  content: z.string().max(30000, 'Nội dung tối đa 30000 ký tự.'),
  lessonOrder: z.number().int().min(0).max(100000),
  slug: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/, 'Mã công pháp chỉ gồm a-z, 0-9, _ và -.'),
  han: z.string().max(16),
  category: z.string().max(64),
  minutes: z.number().int().min(0).max(100000),
  exp: z.number().int().min(0).max(1_000_000),
  tier: z.number().int().min(1).max(10),
  description: z.string().max(5000)
};

const createSchema = z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.'), ...fields }).partial().required({ courseId: true, title: true }).strict();
const updateSchema = z.object({ courseId: z.string().uuid('Mã khóa học không hợp lệ.'), ...fields }).partial().strict();
const idParam = z.object({ id: z.string().min(1).max(64) });

export function lessonRoutes(deps: Deps): Router {
  const r = Router();
  const ok = (data: unknown) => ({ ok: true, data });
  const admin = requirePermission('lesson:write');
  const isAdmin = (role: string) => role === 'administrator';
  r.use(requireAuth);

  r.get('/', async (req, res, next) => {
    try { res.json(ok(await listLessons(deps.prisma, isAdmin(req.auth!.user.role)))); } catch (e) { next(e); }
  });

  r.get('/:id', validate(idParam, 'params'), async (req, res, next) => {
    try { res.json(ok(await getLesson(deps.prisma, parsed<{ id: string }>(req, 'params').id, isAdmin(req.auth!.user.role)))); } catch (e) { next(e); }
  });

  r.post('/', admin, validate(createSchema), async (req, res, next) => {
    try { res.status(201).json(ok(await createLesson(deps.prisma, parsed<LessonInput & { courseId: string; title: string }>(req)))); } catch (e) { next(e); }
  });

  r.put('/:id', admin, validate(idParam, 'params'), validate(updateSchema), async (req, res, next) => {
    try { res.json(ok(await updateLesson(deps.prisma, parsed<{ id: string }>(req, 'params').id, parsed<LessonInput>(req)))); } catch (e) { next(e); }
  });

  r.delete('/:id', admin, validate(idParam, 'params'), async (req, res, next) => {
    try { await deleteLesson(deps.prisma, parsed<{ id: string }>(req, 'params').id); res.json(ok({})); } catch (e) { next(e); }
  });

  return r;
}
