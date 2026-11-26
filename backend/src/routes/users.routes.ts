import { Router } from 'express';
import { z } from 'zod';
import type { Deps } from '../types';
import { parsed, requireAuth, validate } from '../middleware/security';
import { buildProfile } from '../services/profile.service';
import { E } from '../utils/errors';
import { mapUniqueViolation } from '../services/auth.service';

const profileUpdateSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Danh tính cần ít nhất 2 ký tự.').max(80, 'Danh tính tối đa 80 ký tự.').optional(),
    username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, 'Đạo hiệu chỉ gồm 3–20 ký tự chữ, số hoặc gạch dưới.').optional(),
    avatar_url: z
      .string()
      .trim()
      .max(500, 'Đường dẫn ảnh quá dài.')
      .refine((v) => v === '' || /^https:\/\/[^\s]+$/i.test(v), 'Ảnh đại diện phải là đường dẫn https://')
      .optional(),
    biography: z.string().trim().max(2000, 'Tiểu sử tối đa 2000 ký tự.').optional()
  })
  .strict();

export function usersRoutes(deps: Deps): Router {
  const r = Router();
  const ok = (data: unknown) => ({ ok: true, data });
  r.use(requireAuth);

  r.get('/profile', async (req, res, next) => {
    try { res.json(ok(await buildProfile(deps.prisma, req.auth!.user.id, deps.config.timezone))); } catch (e) { next(e); }
  });

  r.put('/profile', validate(profileUpdateSchema), async (req, res, next) => {
    try {
      const id = req.auth!.user.id;
      const b = parsed<z.infer<typeof profileUpdateSchema>>(req);
      if (b.username) {
        const clash = await deps.prisma.user.findFirst({ where: { username: { equals: b.username, mode: 'insensitive' }, id: { not: id } }, select: { id: true } });
        if (clash) throw E.conflict('username_taken', 'username');
      }
      try {
        await deps.prisma.$transaction([
          ...(b.username ? [deps.prisma.user.update({ where: { id }, data: { username: b.username } })] : []),
          deps.prisma.profile.update({
            where: { userId: id },
            data: {
              ...(b.full_name !== undefined ? { fullName: b.full_name } : {}),
              ...(b.avatar_url !== undefined ? { avatarUrl: b.avatar_url || null } : {}),
              ...(b.biography !== undefined ? { biography: b.biography || null } : {})
            }
          }),
          deps.prisma.activityLog.create({ data: { userId: id, kind: 'profile', detail: 'Cập nhật hồ sơ tu sĩ' } })
        ]);
      } catch (e) {
        throw mapUniqueViolation(e) ?? e;
      }
      res.json(ok(await buildProfile(deps.prisma, id, deps.config.timezone)));
    } catch (e) { next(e); }
  });

  r.get('/progress', async (req, res, next) => {
    try {
      const p = await buildProfile(deps.prisma, req.auth!.user.id, deps.config.timezone);
      res.json(ok({
        current_realm: p.current_realm, current_exp: p.current_exp, total_study_time: p.total_study_time,
        learning_streak: p.learning_streak, last_study_date: p.last_study_date, lessons: p.lessons, study_log: p.study_log
      }));
    } catch (e) { next(e); }
  });

  r.get('/events', async (req, res, next) => {
    try {
      const rows = await deps.prisma.activityLog.findMany({ where: { userId: req.auth!.user.id }, orderBy: { createdAt: 'desc' }, take: 24 });
      res.json(ok(rows.map((x) => ({ id: x.id, type: x.kind, text: x.detail, at: x.createdAt.toISOString() }))));
    } catch (e) { next(e); }
  });

  return r;
}
