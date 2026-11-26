import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as, createCtx, register, resetDb, type TestCtx } from './helpers';
import { dayKey } from '../src/utils/dates';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createCtx(); });
afterAll(async () => { await ctx.close(); });
beforeEach(async () => { await resetDb(ctx.prisma); });

const lessonExp = async (slug: string) => (await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug } })).exp;

describe('lesson progress', () => {
  it('saves progress, awards exp exactly once, and is idempotent on repeat', async () => {
    const s = await register(ctx.app);
    const exp = await lessonExp('l01');
    const first = await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    expect(first.status).toBe(200);
    expect(first.body.data.completed).toBe(true);
    expect(first.body.data.profile.current_exp).toBe(exp);
    expect(first.body.data.profile.lessons).toEqual(['l01']);
    expect(first.body.data.progress).toMatchObject({ lesson_id: 'l01', completion_status: true, progress_percentage: 100 });

    const again = await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    expect(again.body.data.profile.current_exp).toBe(exp);
    expect(await ctx.prisma.learningProgress.count()).toBe(1);
  });

  it('revokes exp when a lesson is un-completed, never below zero', async () => {
    const s = await register(ctx.app);
    await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l02', completionStatus: true });
    const undone = await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l02', completionStatus: false });
    expect(undone.body.data.completed).toBe(false);
    expect(undone.body.data.profile.current_exp).toBe(0);
    expect(undone.body.data.profile.lessons).toEqual([]);
  });

  it('lessons can be addressed by uuid and by slug; unknown lessons are 404', async () => {
    const s = await register(ctx.app);
    const l = await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'l03' } });
    expect((await as(ctx.app, s).post('/api/progress').send({ lessonId: l.id, completionStatus: true })).status).toBe(200);
    expect((await as(ctx.app, s).post('/api/progress').send({ lessonId: 'zzz' })).status).toBe(404);
  });

  it('GET /progress lists the caller\'s rows; PUT /progress/:id updates only the owner\'s row', async () => {
    const a = await register(ctx.app);
    const b = await register(ctx.app);
    const created = await as(ctx.app, a).post('/api/progress').send({ lessonId: 'l01', completionStatus: false, progressPercentage: 40 });
    const id = created.body.data.progress.id;
    expect((await as(ctx.app, a).get('/api/progress')).body.data).toHaveLength(1);
    expect((await as(ctx.app, b).get('/api/progress')).body.data).toHaveLength(0);
    expect((await as(ctx.app, b).put(`/api/progress/${id}`).send({ completionStatus: true })).status).toBe(404);
    const upd = await as(ctx.app, a).put(`/api/progress/${id}`).send({ completionStatus: true });
    expect(upd.status).toBe(200);
    expect(upd.body.data.profile.current_exp).toBe(await lessonExp('l01'));
  });

  it('validates input (percentage range, unknown keys)', async () => {
    const s = await register(ctx.app);
    expect((await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l01', progressPercentage: 101 })).status).toBe(400);
    expect((await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l01', current_exp: 99999 })).status).toBe(400);
  });

  it('a student cannot grant themselves exp directly', async () => {
    const s = await register(ctx.app);
    const res = await as(ctx.app, s).put('/api/users/profile').send({ current_exp: 99999 });
    expect(res.status).toBe(400);
    expect((await as(ctx.app, s).get('/api/users/progress')).body.data.current_exp).toBe(0);
  });

  it('persists across a backend restart', async () => {
    const s = await register(ctx.app);
    await as(ctx.app, s).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    await as(ctx.app, s).post('/api/progress/study').send({ minutes: 25 });
    const restarted = await createCtx();
    try {
      const res = await as(restarted.app, s).get('/api/users/progress');
      expect(res.body.data.lessons).toEqual(['l01']);
      expect(res.body.data.total_study_time).toBe(25);
    } finally { await restarted.close(); }
  });
});

describe('study sessions', () => {
  it('awards 11 exp per minute, tracks time, streak and the daily log', async () => {
    const s = await register(ctx.app);
    const res = await as(ctx.app, s).post('/api/progress/study').send({ minutes: 30 });
    expect(res.status).toBe(200);
    expect(res.body.data.gained).toBe(330);
    expect(res.body.data.profile).toMatchObject({ current_exp: 330, total_study_time: 30, learning_streak: 1 });
    const today = dayKey(new Date(), ctx.config.timezone);
    expect(res.body.data.profile.last_study_date).toBe(today);
    expect(res.body.data.profile.study_log[today]).toBe(30);

    const more = await as(ctx.app, s).post('/api/progress/study').send({ minutes: 10 });
    expect(more.body.data.profile).toMatchObject({ total_study_time: 40, learning_streak: 1 });
    expect(more.body.data.profile.study_log[today]).toBe(40);
  });

  it('extends the streak on consecutive days and resets it after a gap', async () => {
    const s = await register(ctx.app);
    const uid = s.profile.user_id;
    const day = (n: number) => new Date(`${dayKey(new Date(Date.now() - n * 86_400_000), ctx.config.timezone)}T00:00:00Z`);
    await ctx.prisma.cultivationProgress.update({ where: { userId: uid }, data: { lastStudyDate: day(1), learningStreak: 4 } });
    expect((await as(ctx.app, s).post('/api/progress/study').send({ minutes: 5 })).body.data.profile.learning_streak).toBe(5);
    await ctx.prisma.cultivationProgress.update({ where: { userId: uid }, data: { lastStudyDate: day(3), learningStreak: 9 } });
    expect((await as(ctx.app, s).post('/api/progress/study').send({ minutes: 5 })).body.data.profile.learning_streak).toBe(1);
  });

  it('reports a realm breakthrough and logs it', async () => {
    const s = await register(ctx.app);
    const res = await as(ctx.app, s).post('/api/progress/study').send({ minutes: 120 });
    expect(res.body.data.profile.current_exp).toBe(1320);
    expect(res.body.data.profile.current_realm).toBe(2);
    expect(res.body.data.breakthrough).toMatchObject({ id: 2, name: 'Trúc Cơ' });
    const row = await ctx.prisma.cultivationProgress.findUniqueOrThrow({ where: { userId: s.profile.user_id } });
    expect(row.currentRealm).toBe('truc-co');
    const events = (await as(ctx.app, s).get('/api/users/events')).body.data;
    expect(events.map((e: any) => e.type)).toEqual(expect.arrayContaining(['join', 'study', 'realm']));
  });

  it('rejects bad minutes', async () => {
    const s = await register(ctx.app);
    for (const minutes of [0, -5, 721, 1.5, '30']) {
      expect((await as(ctx.app, s).post('/api/progress/study').send({ minutes })).status, String(minutes)).toBe(400);
    }
  });

  it('does not lose updates under concurrency', async () => {
    const s = await register(ctx.app);
    const n = 8;
    const rs = await Promise.all(Array.from({ length: n }, () => as(ctx.app, s).post('/api/progress/study').send({ minutes: 10 })));
    expect(rs.every((r) => r.status === 200)).toBe(true);
    const p = (await as(ctx.app, s).get('/api/users/progress')).body.data;
    expect(p.total_study_time).toBe(10 * n);
    expect(p.current_exp).toBe(110 * n);
    expect(p.study_log[dayKey(new Date(), ctx.config.timezone)]).toBe(10 * n);
  });

  it('does not double-award a lesson under concurrent completion', async () => {
    const s = await register(ctx.app);
    const rs = await Promise.all(Array.from({ length: 6 }, () => as(ctx.app, s).post('/api/progress').send({ lessonId: 'l01', completionStatus: true })));
    expect(rs.every((r) => r.status === 200)).toBe(true);
    expect((await as(ctx.app, s).get('/api/users/progress')).body.data.current_exp).toBe(await lessonExp('l01'));
  });
});
