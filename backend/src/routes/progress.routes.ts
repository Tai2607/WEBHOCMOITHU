import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../types';
import { parsed, requireAuth, validate } from '../middleware/security';
import { listProgress, recordStudy, setLessonProgress } from '../services/progress.service';

const upsertSchema = z
  .object({
    lessonId: z.string().min(1).max(64),
    completionStatus: z.boolean().optional(),
    progressPercentage: z.number().int().min(0).max(100).optional()
  })
  .strict();

const updateSchema = z
  .object({ completionStatus: z.boolean().optional(), progressPercentage: z.number().int().min(0).max(100).optional() })
  .strict();

const idParam = z.object({ id: z.string().uuid('Mã tiến trình không hợp lệ.') });
const studySchema = z.object({ minutes: z.number().int('Số phút phải là số nguyên.').min(1, 'Tối thiểu 1 phút.').max(720, 'Tối đa 720 phút mỗi lần.') }).strict();

export function progressRoutes(deps: Deps): Router {
  const r = Router();
  const ok = (data: unknown) => ({ ok: true, data });
  r.use(requireAuth);

  r.get('/', async (req, res, next) => {
    try { res.json(ok(await listProgress(deps, req.auth!.user.id))); } catch (e) { next(e); }
  });

  r.post('/study', validate(studySchema), async (req, res, next) => {
    try { res.json(ok(await recordStudy(deps, req.auth!.user.id, parsed<{ minutes: number }>(req).minutes))); } catch (e) { next(e); }
  });

  r.post('/', validate(upsertSchema), async (req, res, next) => {
    try { res.json(ok(await setLessonProgress(deps, req.auth!.user.id, parsed(req)))); } catch (e) { next(e); }
  });

  r.put('/:id', validate(idParam, 'params'), validate(updateSchema), async (req, res, next) => {
    try {
      const id = parsed<{ id: string }>(req, 'params').id;
      res.json(ok(await setLessonProgress(deps, req.auth!.user.id, { ...parsed<object>(req), progressId: id })));
    } catch (e) { next(e); }
  });

  return r;
}
