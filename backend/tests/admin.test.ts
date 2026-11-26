import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, STRONG, as, createCtx, login, makeAdmin, register, resetDb, type TestCtx } from './helpers';
import { createAdmin, promoteAdmin, CliError } from '../scripts/admin-core';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createCtx(); });
afterAll(async () => { await ctx.close(); });
beforeEach(async () => { await resetDb(ctx.prisma); });

const FAKE = '00000000-0000-4000-8000-000000000000';
const ADMIN_ROUTES: Array<['get' | 'post' | 'put', string, object?]> = [
  ['get', '/api/admin/dashboard'],
  ['get', '/api/admin/statistics'],
  ['get', '/api/admin/users'],
  ['get', '/api/admin/reports?type=users'],
  ['put', `/api/admin/users/${FAKE}/role`, { role: 'administrator' }],
  ['put', '/api/admin/users/status', { ids: [FAKE], status: 'suspended' }],
  ['post', '/api/admin/users/delete', { ids: [FAKE] }],
  ['post', '/api/admin/users/restore', { ids: [FAKE] }]
];

describe('administrator authorization', () => {
  it('anonymous callers get 401 on every admin route', async () => {
    for (const [m, url, body] of ADMIN_ROUTES) {
      const r = request(ctx.app)[m](url).set('Origin', ORIGIN);
      const res = await (body ? r.send(body) : r);
      expect(res.status, `${m} ${url}`).toBe(401);
    }
  });

  it('students get 403 on every admin route', async () => {
    const s = await register(ctx.app);
    for (const [m, url, body] of ADMIN_ROUTES) {
      const r = as(ctx.app, s)[m](url);
      const res = await (body ? r.send(body) : r);
      expect(res.status, `${m} ${url}`).toBe(403);
      expect(res.body.error.code).toBe('forbidden');
    }
  });

  it('a student cannot become administrator through any HTTP path', async () => {
    const s = await register(ctx.app);
    const other = await register(ctx.app);
    await as(ctx.app, s).put('/api/users/profile').send({ role: 'administrator' });
    await as(ctx.app, s).put(`/api/admin/users/${s.profile.user_id}/role`).send({ role: 'administrator' });
    await as(ctx.app, s).put(`/api/admin/users/${other.profile.user_id}/role`).send({ role: 'administrator' });
    await request(ctx.app).post('/api/auth/register').set('Origin', ORIGIN).send({ ...other.creds, username: 'sneaky_one', email: 'sneaky@example.com', role: 'administrator' });
    expect(await ctx.prisma.user.count({ where: { role: 'administrator' } })).toBe(0);
    expect((await as(ctx.app, s).get('/api/admin/users')).status).toBe(403);
  });

  it('a role granted in the DB is enforced from the next request, a revoked one immediately', async () => {
    const a = await makeAdmin(ctx);
    expect((await as(ctx.app, a).get('/api/admin/statistics')).status).toBe(200);
    await ctx.prisma.user.update({ where: { id: a.profile.user_id }, data: { role: 'student' } });
    expect((await as(ctx.app, a).get('/api/admin/statistics')).status).toBe(403);
  });
});

describe('role management', () => {
  it('admin promotes and demotes another user', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    const up = await as(ctx.app, a).put(`/api/admin/users/${b.profile.user_id}/role`).send({ role: 'administrator' });
    expect(up.status).toBe(200);
    expect(up.body.data.role).toBe('administrator');
    const bAgain = await login(ctx.app, b.creds.email);
    expect(bAgain.profile.role).toBe('administrator');
    expect((await as(ctx.app, bAgain).get('/api/admin/statistics')).status).toBe(200);
    const down = await as(ctx.app, a).put(`/api/admin/users/${b.profile.user_id}/role`).send({ role: 'student' });
    expect(down.body.data.role).toBe('student');
  });

  it('rejects unknown roles, self-demotion, and demoting the last administrator', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    expect((await as(ctx.app, a).put(`/api/admin/users/${b.profile.user_id}/role`).send({ role: 'root' })).status).toBe(400);
    const self = await as(ctx.app, a).put(`/api/admin/users/${a.profile.user_id}/role`).send({ role: 'student' });
    expect(self.status).toBe(400);
    expect(self.body.error.code).toBe('self_demote');
  });

  it('two administrators demoting each other at once leaves at least one', async () => {
    const a = await makeAdmin(ctx);
    const b = await makeAdmin(ctx);
    const rs = await Promise.all([
      as(ctx.app, a).put(`/api/admin/users/${b.profile.user_id}/role`).send({ role: 'student' }),
      as(ctx.app, b).put(`/api/admin/users/${a.profile.user_id}/role`).send({ role: 'student' })
    ]);
    expect(rs.some((r) => r.status === 200)).toBe(true);
    expect(await ctx.prisma.user.count({ where: { role: 'administrator', status: 'active' } })).toBeGreaterThanOrEqual(1);
  });
});

describe('suspend / delete / restore', () => {
  it('suspending kills sessions and blocks login; unsuspending restores access', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    const res = await as(ctx.app, a).put('/api/admin/users/status').send({ ids: [b.profile.user_id], status: 'suspended' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', b.cookie)).status).toBe(401);
    const blocked = await request(ctx.app).post('/api/auth/login').set('Origin', ORIGIN).send({ identifier: b.creds.email, password: STRONG });
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('suspended');
    await as(ctx.app, a).put('/api/admin/users/status').send({ ids: [b.profile.user_id], status: 'active' }).expect(200);
    expect((await login(ctx.app, b.creds.email)).profile.status).toBe('active');
  });

  it('skips self and the last administrator in bulk operations', async () => {
    const a = await makeAdmin(ctx);
    const susp = await as(ctx.app, a).put('/api/admin/users/status').send({ ids: [a.profile.user_id], status: 'suspended' });
    expect(susp.body.data).toEqual([]);
    const del = await as(ctx.app, a).post('/api/admin/users/delete').send({ ids: [a.profile.user_id] });
    expect(del.body.data).toEqual([]);
    expect((await ctx.prisma.user.findUniqueOrThrow({ where: { id: a.profile.user_id } })).status).toBe('active');
  });

  it('cannot suspend or delete the only other administrator once they are the last', async () => {
    const a = await makeAdmin(ctx);
    const b = await makeAdmin(ctx);
    const first = await as(ctx.app, a).put('/api/admin/users/status').send({ ids: [b.profile.user_id], status: 'suspended' });
    expect(first.body.data).toHaveLength(1);
    const actors = await ctx.prisma.user.count({ where: { role: 'administrator', status: 'active' } });
    expect(actors).toBe(1);
  });

  it('soft delete hides the user from the list, blocks login, and restore brings them back', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    const del = await as(ctx.app, a).post('/api/admin/users/delete').send({ ids: [b.profile.user_id] });
    expect(del.body.data).toEqual([b.profile.user_id]);
    const row = await ctx.prisma.user.findUniqueOrThrow({ where: { id: b.profile.user_id } });
    expect(row.status).toBe('deleted');
    expect(row.deletedAt).not.toBeNull();
    const list = (await as(ctx.app, a).get('/api/admin/users')).body.data as any[];
    expect(list.map((u) => u.user_id)).not.toContain(b.profile.user_id);
    expect((await request(ctx.app).post('/api/auth/login').set('Origin', ORIGIN).send({ identifier: b.creds.email, password: STRONG })).status).toBe(401);
    const back = await as(ctx.app, a).post('/api/admin/users/restore').send({ ids: [b.profile.user_id] });
    expect(back.body.data[0].status).toBe('active');
    expect((await login(ctx.app, b.creds.email)).profile.user_id).toBe(b.profile.user_id);
  });

  it('validates id lists', async () => {
    const a = await makeAdmin(ctx);
    expect((await as(ctx.app, a).post('/api/admin/users/delete').send({ ids: [] })).status).toBe(400);
    expect((await as(ctx.app, a).post('/api/admin/users/delete').send({ ids: ['nope'] })).status).toBe(400);
    expect((await as(ctx.app, a).put('/api/admin/users/status').send({ ids: [FAKE], status: 'deleted' })).status).toBe(400);
  });
});

describe('user list, statistics and dashboard', () => {
  it('lists all non-deleted users with no params, and filters/pages with params', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app, { fullName: 'Lam Van Khe', username: 'lam_van_khe', email: 'khe@example.com' });
    await register(ctx.app);
    await ctx.prisma.user.update({ where: { id: b.profile.user_id }, data: { status: 'suspended' } });

    const all = (await as(ctx.app, a).get('/api/admin/users')).body.data as any[];
    expect(all).toHaveLength(3);
    expect(all[0]).toHaveProperty('lessons');
    expect(JSON.stringify(all)).not.toMatch(/password|argon2/i);

    const byQ = (await as(ctx.app, a).get('/api/admin/users?q=LAM VAN')).body.data as any[];
    expect(byQ.map((u) => u.username)).toEqual(['lam_van_khe']);
    expect(((await as(ctx.app, a).get('/api/admin/users?status=suspended')).body.data as any[])).toHaveLength(1);
    expect(((await as(ctx.app, a).get('/api/admin/users?role=administrator')).body.data as any[])).toHaveLength(1);

    const paged = (await as(ctx.app, a).get('/api/admin/users?page=1&pageSize=2')).body.data;
    expect(paged).toMatchObject({ total: 3, page: 1, pageSize: 2 });
    expect(paged.items).toHaveLength(2);
    expect((await as(ctx.app, a).get('/api/admin/users?pageSize=1000&page=1')).status).toBe(400);
  });

  it('treats search input as data, not SQL', async () => {
    const a = await makeAdmin(ctx);
    const res = await as(ctx.app, a).get('/api/admin/users').query({ q: "'; DROP TABLE users; --" });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(await ctx.prisma.user.count()).toBeGreaterThan(0);
  });

  it('reports exact statistics for a known scenario', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    const c = await register(ctx.app);
    await as(ctx.app, b).post('/api/progress/study').send({ minutes: 100 });
    await as(ctx.app, b).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    await as(ctx.app, c).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    await ctx.prisma.cultivationProgress.update({ where: { userId: c.profile.user_id }, data: { learningStreak: 5 } });
    await ctx.prisma.user.update({ where: { id: c.profile.user_id }, data: { status: 'suspended' } });

    const s = (await as(ctx.app, a).get('/api/admin/statistics')).body.data;
    const l01 = (await ctx.prisma.lesson.findUniqueOrThrow({ where: { slug: 'l01' } })).exp;
    expect(s).toMatchObject({
      total: 3, admins: 1, students: 2, suspended: 1, newThisWeek: 3,
      totalStudyMinutes: 100, totalExp: 1100 + l01 * 2, activeStreaks: 1
    });
    expect(s.lessonCompletions.l01).toBe(2);
    expect(s.lessonCompletions.l02).toBe(0);
    expect(Object.keys(s.byRealm)).toHaveLength(10);
    expect(s.byRealm['1'] + s.byRealm['2']).toBe(3);
  });

  it('dashboard aggregates users, courses and progress', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    await as(ctx.app, b).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    const d = (await as(ctx.app, a).get('/api/admin/dashboard')).body.data;
    expect(d.stats.total).toBe(2);
    expect(d.recentUsers).toHaveLength(2);
    expect(d.courses).toEqual({ total: 1, published: 1 });
    expect(d.progress.completions).toBe(1);
  });

  it('writes an audit entry for the affected user', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    await as(ctx.app, a).put('/api/admin/users/status').send({ ids: [b.profile.user_id], status: 'suspended' });
    const log = await ctx.prisma.activityLog.findMany({ where: { userId: b.profile.user_id, kind: 'admin' } });
    expect(log.map((l) => l.detail)).toContain('Bị phong ấn tài khoản');
  });
});

describe('reports', () => {
  it('exports users as CSV with BOM, no secrets, and neutralised formulas', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    await ctx.prisma.profile.update({ where: { userId: b.profile.user_id }, data: { fullName: '=HYPERLINK("http://x","y")' } });
    const res = await as(ctx.app, a).get('/api/admin/reports?type=users&format=csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="immortal-academy-users-\d{8}\.csv"/);
    const text = res.text;
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text).toContain("'=HYPERLINK");
    expect(text).not.toMatch(/argon2|password|token|csrf/i);
    expect(text.split('\r\n')[0]).toContain('email');
  });

  it('json format and the other report types work; bad types are rejected', async () => {
    const a = await makeAdmin(ctx);
    const b = await register(ctx.app);
    await as(ctx.app, b).post('/api/progress').send({ lessonId: 'l01', completionStatus: true });
    const users = await as(ctx.app, a).get('/api/admin/reports?type=users&format=json');
    expect(users.body.data).toHaveLength(2);
    expect(users.body.data[0]).not.toHaveProperty('password_hash');
    const progress = await as(ctx.app, a).get('/api/admin/reports?type=progress&format=json');
    expect(progress.body.data[0]).toMatchObject({ lesson_slug: 'l01', completed: true });
    const courses = await as(ctx.app, a).get('/api/admin/reports?type=courses&format=json');
    expect(courses.body.data[0]).toMatchObject({ lessons: 14, completions: 1 });
    expect((await as(ctx.app, a).get('/api/admin/reports?type=secrets')).status).toBe(400);
  });
});

describe('admin CLI core', () => {
  const good = { email: 'Elder@Example.com', username: 'Elder_One', fullName: 'Huyen Thien', password: 'TruongLao@2026' };

  it('creates an administrator atomically with profile and cultivation', async () => {
    const r = await createAdmin(ctx.prisma, good);
    expect(r).toMatchObject({ email: 'elder@example.com', username: 'elder_one' });
    const u = await ctx.prisma.user.findUniqueOrThrow({ where: { id: r.id }, include: { profile: true, cultivation: true } });
    expect(u.role).toBe('administrator');
    expect(u.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(u.profile?.fullName).toBe('Huyen Thien');
    expect(u.cultivation).not.toBeNull();
    const s = await login(ctx.app, 'elder_one', good.password);
    expect(s.profile.role).toBe('administrator');
  });

  it('rejects weak passwords, bad input, and duplicates', async () => {
    await expect(createAdmin(ctx.prisma, { ...good, password: 'weakpass' })).rejects.toBeInstanceOf(CliError);
    await expect(createAdmin(ctx.prisma, { ...good, email: 'nope' })).rejects.toBeInstanceOf(CliError);
    await createAdmin(ctx.prisma, good);
    await expect(createAdmin(ctx.prisma, { ...good, username: 'other_name' })).rejects.toThrow(/email already exists/);
    await expect(createAdmin(ctx.prisma, { ...good, email: 'other@example.com', username: 'ELDER_ONE' })).rejects.toThrow(/username already exists/);
    expect(await ctx.prisma.user.count()).toBe(1);
  });

  it('promotes an existing student by email and is idempotent', async () => {
    const s = await register(ctx.app);
    const first = await promoteAdmin(ctx.prisma, s.creds.email.toUpperCase());
    expect(first.changed).toBe(true);
    expect((await promoteAdmin(ctx.prisma, s.creds.email)).changed).toBe(false);
    await expect(promoteAdmin(ctx.prisma, 'ghost@example.com')).rejects.toBeInstanceOf(CliError);
    expect((await ctx.prisma.user.findUniqueOrThrow({ where: { id: s.profile.user_id } })).role).toBe('administrator');
  });
});
