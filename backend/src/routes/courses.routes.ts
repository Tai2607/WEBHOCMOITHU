import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../types';
import { parsed, requireAuth, requirePermission, validate } from '../middleware/security';
import { createCourse, deleteCourse, getCourse, listCourses, updateCourse, type CourseInput } from '../services/course.service';

const title = z.string().trim().min(1, 'Tên khóa học không được để trống.').max(200, 'Tên khóa học tối đa 200 ký tự.');
const description = z.string().max(5000, 'Mô tả tối đa 5000 ký tự.');
const thumbnail = z.union([z.literal(''), z.string().max(512, 'Ảnh bìa tối đa 512 ký tự.').url('Ảnh bìa phải là đường dẫn https.').refine((v) => v.startsWith('https://'), 'Ảnh bìa phải là đường dẫn https.')]);
const status = z.enum(['draft', 'published', 'archived'], { errorMap: () => ({ message: 'Trạng thái không hợp lệ.' }) });

const createSchema = z.object({ title, description: description.optional(), thumbnail: thumbnail.optional(), status: status.optional() }).strict();
const updateSchema = z.object({ title: title.optional(), description: description.optional(), thumbnail: thumbnail.optional(), status: status.optional() }).strict();
const idParam = z.object({ id: z.string().min(1).max(64) });

export function courseRoutes(deps: Deps): Router {
  const r = Router();
  const ok = (data: unknown) => ({ ok: true, data });
  const admin = requirePermission('course:write');
  r.use(requireAuth);

  r.get('/', async (req, res, next) => {
    try { res.json(ok(await listCourses(deps.prisma, req.auth!.user.role === 'administrator'))); } catch (e) { next(e); }
  });

  r.get('/:id', validate(idParam, 'params'), async (req, res, next) => {
    try { res.json(ok(await getCourse(deps.prisma, parsed<{ id: string }>(req, 'params').id, req.auth!.user.role === 'administrator'))); } catch (e) { next(e); }
  });

  r.post('/', admin, validate(createSchema), async (req, res, next) => {
    try { res.status(201).json(ok(await createCourse(deps.prisma, parsed<CourseInput & { title: string }>(req)))); } catch (e) { next(e); }
  });

  r.put('/:id', admin, validate(idParam, 'params'), validate(updateSchema), async (req, res, next) => {
    try { res.json(ok(await updateCourse(deps.prisma, parsed<{ id: string }>(req, 'params').id, parsed<CourseInput>(req)))); } catch (e) { next(e); }
  });

  r.delete('/:id', admin, validate(idParam, 'params'), async (req, res, next) => {
    try { await deleteCourse(deps.prisma, parsed<{ id: string }>(req, 'params').id); res.json(ok({})); } catch (e) { next(e); }
  });

  return r;
}
