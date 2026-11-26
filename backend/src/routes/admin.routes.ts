import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../types';
import { parsed, requireAdmin, validate } from '../middleware/security';
import {
  buildReport, changeRole, dashboard, listUsers, reportCsv, restore, setStatus, softDelete, statistics,
  type ReportType, type UserQuery
} from '../services/admin.service';

const ids = z.array(z.string().uuid('Mã đệ tử không hợp lệ.')).min(1, 'Cần chọn ít nhất một đệ tử.').max(200, 'Tối đa 200 đệ tử mỗi lần.');
const idsSchema = z.object({ ids }).strict();
const statusSchema = z.object({ ids, status: z.enum(['active', 'suspended'], { errorMap: () => ({ message: 'Trạng thái không hợp lệ.' }) }) }).strict();
const roleSchema = z.object({ role: z.enum(['student', 'administrator'], { errorMap: () => ({ message: 'Vai trò không hợp lệ.' }) }) }).strict();
const idParam = z.object({ id: z.string().uuid('Mã đệ tử không hợp lệ.') });
const usersQuery = z
  .object({
    q: z.string().trim().max(100).optional(),
    role: z.enum(['student', 'administrator']).optional(),
    status: z.enum(['active', 'suspended']).optional(),
    page: z.coerce.number().int().min(1).max(1_000_000).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
    sort: z.enum(['newest', 'oldest', 'name', 'exp']).optional()
  })
  .strict();
const reportQuery = z
  .object({
    type: z.enum(['users', 'progress', 'courses'], { errorMap: () => ({ message: 'Loại báo cáo không hợp lệ.' }) }),
    format: z.enum(['csv', 'json']).default('csv')
  })
  .strict();

export function adminRoutes(deps: Deps): Router {
  const r = Router();
  const ok = (data: unknown) => ({ ok: true, data });
  r.use(requireAdmin);

  r.get('/dashboard', async (_req, res, next) => {
    try { res.json(ok(await dashboard(deps))); } catch (e) { next(e); }
  });

  r.get('/statistics', async (_req, res, next) => {
    try { res.json(ok(await statistics(deps.prisma))); } catch (e) { next(e); }
  });

  r.get('/users', validate(usersQuery, 'query'), async (req, res, next) => {
    try { res.json(ok(await listUsers(deps, parsed<UserQuery>(req, 'query')))); } catch (e) { next(e); }
  });

  r.put('/users/status', validate(statusSchema), async (req, res, next) => {
    try {
      const b = parsed<{ ids: string[]; status: 'active' | 'suspended' }>(req);
      res.json(ok(await setStatus(deps, req.auth!.user.id, b.ids, b.status)));
    } catch (e) { next(e); }
  });

  r.put('/users/:id/role', validate(idParam, 'params'), validate(roleSchema), async (req, res, next) => {
    try {
      res.json(ok(await changeRole(deps, req.auth!.user.id, parsed<{ id: string }>(req, 'params').id, parsed<{ role: 'student' | 'administrator' }>(req).role)));
    } catch (e) { next(e); }
  });

  r.post('/users/delete', validate(idsSchema), async (req, res, next) => {
    try { res.json(ok(await softDelete(deps, req.auth!.user.id, parsed<{ ids: string[] }>(req).ids))); } catch (e) { next(e); }
  });

  r.post('/users/restore', validate(idsSchema), async (req, res, next) => {
    try { res.json(ok(await restore(deps, req.auth!.user.id, parsed<{ ids: string[] }>(req).ids))); } catch (e) { next(e); }
  });

  r.get('/reports', validate(reportQuery, 'query'), async (req, res, next) => {
    try {
      const q = parsed<{ type: ReportType; format: 'csv' | 'json' }>(req, 'query');
      const report = await buildReport(deps.prisma, q.type);
      if (q.format === 'json') return void res.json(ok(report.objects));
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      res
        .status(200)
        .set('Content-Type', 'text/csv; charset=utf-8')
        .set('Content-Disposition', `attachment; filename="immortal-academy-${q.type}-${stamp}.csv"`)
        .set('Cache-Control', 'no-store')
        .send(reportCsv(report));
    } catch (e) { next(e); }
  });

  return r;
}
