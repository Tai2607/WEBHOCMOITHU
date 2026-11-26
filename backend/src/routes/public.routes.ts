import { Router } from 'express';
import type { Deps } from '../types';
import { dbIsUp } from '../db/prisma';

export function publicRoutes(deps: Deps): Router {
  const r = Router();

  r.get('/health', async (_req, res) => {
    const up = await dbIsUp(deps.prisma);
    res.status(up ? 200 : 503).json({
      status: up ? 'ok' : 'degraded',
      db: up ? 'up' : 'down',
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString()
    });
  });

  r.get('/public/stats', async (_req, res, next) => {
    try {
      const [disciples, agg, lessons] = await Promise.all([
        deps.prisma.user.count({ where: { status: { not: 'deleted' } } }),
        deps.prisma.cultivationProgress.aggregate({ _sum: { totalStudyTime: true }, where: { user: { status: { not: 'deleted' } } } }),
        deps.prisma.lesson.count({ where: { course: { status: 'published' } } })
      ]);
      res.json({ ok: true, data: { disciples, studyMinutes: agg._sum.totalStudyTime ?? 0, lessons } });
    } catch (e) { next(e); }
  });

  return r;
}
