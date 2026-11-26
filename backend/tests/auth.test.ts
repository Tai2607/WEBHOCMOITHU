import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, STRONG, as, cookieOf, createCtx, login, register, resetDb, uniq, type TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createCtx(); });
afterAll(async () => { await ctx.close(); });
beforeEach(async () => { await resetDb(ctx.prisma); });

const post = (url: string, body: unknown) => request(ctx.app).post(url).set('Origin', ORIGIN).send(body as object);
const valid = () => ({ ...uniq(), password: STRONG, confirmPassword: STRONG, acceptTerms: true });

describe('registration', () => {
  it('registers a student, hashes with argon2id, stores user + profile + cultivation', async () => {
    const body = valid();
    const res = await post('/api/auth/register', body);
    expect(res.status).toBe(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.profile).toMatchObject({ role: 'student', status: 'active', username: body.username, email: body.email, current_realm: 1, current_exp: 0 });
    expect(JSON.stringify(res.body)).not.toMatch(/password|argon2/i);

    const user = await ctx.prisma.user.findUniqueOrThrow({ where: { email: body.email }, include: { profile: true, cultivation: true } });
    expect(user.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(user.passwordHash).not.toContain(STRONG);
    expect(user.role).toBe('student');
    expect(user.profile?.fullName).toBe(body.fullName);
    expect(user.cultivation?.currentExp).toBe(0);
  });

  it('sets an HttpOnly session cookie and issues a CSRF token', async () => {
    const res = await post('/api/auth/register', valid());
    const raw = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('ia_session='))!;
    expect(raw).toMatch(/HttpOnly/i);
    expect(raw).toMatch(/SameSite=Lax/i);
    expect(res.body.data.csrfToken).toMatch(/^[a-f0-9]{64}$/);
  });

  it('rejects duplicate email, including different letter case', async () => {
    const a = valid();
    await post('/api/auth/register', a).expect(201);
    const dup = await post('/api/auth/register', { ...valid(), email: a.email.toUpperCase() });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('email_taken');
  });

  it('rejects duplicate username case-insensitively', async () => {
    const a = valid();
    await post('/api/auth/register', a).expect(201);
    const dup = await post('/api/auth/register', { ...valid(), username: a.username.toUpperCase() });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('username_taken');
  });

  it.each([
    ['invalid email', { email: 'not-an-email' }, 'email'],
    ['weak password', { password: 'abc12345', confirmPassword: 'abc12345' }, 'password'],
    ['short password', { password: 'Ab1', confirmPassword: 'Ab1' }, 'password'],
    ['password mismatch', { confirmPassword: 'Different@2026x' }, 'confirmPassword'],
    ['terms not accepted', { acceptTerms: false }, 'acceptTerms'],
    ['bad username', { username: 'a b' }, 'username'],
    ['short name', { fullName: 'A' }, 'fullName']
  ])('rejects %s', async (_n, over, field) => {
    const res = await post('/api/auth/register', { ...valid(), ...over });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    expect(res.body.error.fields).toHaveProperty(field);
  });

  it.each([['role', 'administrator'], ['status', 'active'], ['is_active', true], ['isActive', true]])(
    'refuses a client-supplied %s and creates nothing',
    async (key, value) => {
      const body = { ...valid(), [key]: value };
      const res = await post('/api/auth/register', body);
      expect(res.status).toBe(400);
      expect(await ctx.prisma.user.count({ where: { email: body.email } })).toBe(0);
    }
  );

  it('is atomic: a failure inside the transaction leaves no orphan rows', async () => {
    const failing = await createCtx({}, { onRegisterTx: async () => { throw new Error('boom'); } });
    try {
      const body = valid();
      const res = await request(failing.app).post('/api/auth/register').set('Origin', ORIGIN).send(body);
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('internal_error');
      expect(JSON.stringify(res.body)).not.toContain('boom');
      expect(await ctx.prisma.user.count({ where: { email: body.email } })).toBe(0);
      expect(await ctx.prisma.profile.count()).toBe(0);
      expect(await ctx.prisma.cultivationProgress.count()).toBe(0);
    } finally { await failing.close(); }
  });

  it('survives a simultaneous duplicate registration (race) with one winner', async () => {
    const body = valid();
    const rs = await Promise.all([post('/api/auth/register', body), post('/api/auth/register', body)]);
    const codes = rs.map((r) => r.status).sort();
    expect(codes[0]).toBe(201);
    expect(codes[1]).toBe(409);
    expect(await ctx.prisma.user.count({ where: { email: body.email } })).toBe(1);
  });
});

describe('login / session / logout', () => {
  it('logs in by email and by username (any case)', async () => {
    const s = await register(ctx.app);
    const byEmail = await post('/api/auth/login', { identifier: s.creds.email.toUpperCase(), password: STRONG });
    const byName = await post('/api/auth/login', { identifier: s.creds.username.toUpperCase(), password: STRONG });
    expect(byEmail.status).toBe(200);
    expect(byName.status).toBe(200);
    expect(byName.body.data.profile.user_id).toBe(s.profile.user_id);
  });

  it('gives an identical error for a wrong password and an unknown user', async () => {
    const s = await register(ctx.app);
    const wrong = await post('/api/auth/login', { identifier: s.creds.email, password: 'Wrong@2026pass' });
    const none = await post('/api/auth/login', { identifier: 'nobody_here', password: 'Wrong@2026pass' });
    expect(wrong.status).toBe(401);
    expect(none.status).toBe(401);
    expect(wrong.body).toEqual(none.body);
    expect(wrong.body.error.code).toBe('invalid_credentials');
  });

  it('restores the session from the cookie (page refresh)', async () => {
    const s = await register(ctx.app);
    const me = await request(ctx.app).get('/api/auth/me').set('Cookie', s.cookie);
    expect(me.status).toBe(200);
    expect(me.body.data.profile.user_id).toBe(s.profile.user_id);
    expect(me.body.data.csrfToken).toBe(s.csrf);
  });

  it('logout invalidates the session server-side', async () => {
    const s = await register(ctx.app);
    await as(ctx.app, s).post('/api/auth/logout').expect(200);
    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', s.cookie)).status).toBe(401);
    expect(await ctx.prisma.userSession.count()).toBe(0);
  });

  it('stores only a hash of the session token', async () => {
    const s = await register(ctx.app);
    const token = s.cookie.split('=')[1];
    const rows = await ctx.prisma.userSession.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).not.toBe(token);
    expect(rows[0].tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('rejects an expired session', async () => {
    const s = await register(ctx.app);
    await ctx.prisma.userSession.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', s.cookie)).status).toBe(401);
  });

  it('non-remembered sessions use a session cookie (no Max-Age)', async () => {
    const s = await register(ctx.app);
    const res = await post('/api/auth/login', { identifier: s.creds.email, password: STRONG, remember: false });
    const raw = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('ia_session='))!;
    expect(raw).not.toMatch(/Max-Age|Expires/i);
    expect(cookieOf(res)).not.toBe('');
  });

  it('blocks suspended users from logging in and kills their sessions', async () => {
    const s = await register(ctx.app);
    await ctx.prisma.user.update({ where: { id: s.profile.user_id }, data: { status: 'suspended' } });
    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', s.cookie)).status).toBe(401);
    const res = await post('/api/auth/login', { identifier: s.creds.email, password: STRONG });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('suspended');
  });

  it('username availability', async () => {
    const s = await register(ctx.app);
    const taken = await request(ctx.app).get('/api/auth/username-available').query({ username: s.creds.username.toUpperCase() });
    expect(taken.body.data).toEqual({ valid: true, available: false });
    const free = await request(ctx.app).get('/api/auth/username-available').query({ username: 'free_name_1' });
    expect(free.body.data).toEqual({ valid: true, available: true });
    const bad = await request(ctx.app).get('/api/auth/username-available').query({ username: 'a b' });
    expect(bad.body.data).toEqual({ valid: false, available: false });
  });
});

describe('protection', () => {
  it('rejects protected routes without authentication', async () => {
    for (const url of ['/api/auth/me', '/api/users/profile', '/api/users/progress', '/api/users/events']) {
      const res = await request(ctx.app).get(url);
      expect(res.status, url).toBe(401);
      expect(res.body).toMatchObject({ ok: false, error: { code: 'unauthenticated' } });
    }
  });

  it('requires the CSRF token on authenticated state-changing requests', async () => {
    const s = await register(ctx.app);
    const noToken = await request(ctx.app).put('/api/users/profile').set('Cookie', s.cookie).set('Origin', ORIGIN).send({ full_name: 'Moi Ten' });
    expect(noToken.status).toBe(403);
    expect(noToken.body.error.code).toBe('csrf_failed');
    const bad = await request(ctx.app).put('/api/users/profile').set('Cookie', s.cookie).set('Origin', ORIGIN).set('X-CSRF-Token', 'x'.repeat(64)).send({ full_name: 'Moi Ten' });
    expect(bad.status).toBe(403);
    await as(ctx.app, s).put('/api/users/profile').send({ full_name: 'Moi Ten' }).expect(200);
  });

  it('rejects state-changing requests from a foreign Origin', async () => {
    const s = await register(ctx.app);
    const res = await request(ctx.app).post('/api/auth/logout').set('Cookie', s.cookie).set('Origin', 'https://evil.example').set('X-CSRF-Token', s.csrf);
    expect(res.status).toBe(403);
    expect(await ctx.prisma.userSession.count()).toBe(1);
  });

  it('sends security headers and no x-powered-by; CORS only echoes allowed origins', async () => {
    const ok = await request(ctx.app).get('/api/health').set('Origin', ORIGIN);
    expect(ok.headers['x-powered-by']).toBeUndefined();
    expect(ok.headers['x-content-type-options']).toBe('nosniff');
    expect(ok.headers['content-security-policy']).toContain("default-src 'none'");
    expect(ok.headers['access-control-allow-origin']).toBe(ORIGIN);
    expect(ok.headers['access-control-allow-credentials']).toBe('true');
    const evil = await request(ctx.app).get('/api/health').set('Origin', 'https://evil.example');
    expect(evil.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects oversized bodies and malformed JSON with the error envelope', async () => {
    const big = await request(ctx.app).post('/api/auth/login').set('Origin', ORIGIN).send({ identifier: 'x', password: 'y'.repeat(40_000) });
    expect(big.status).toBe(413);
    const bad = await request(ctx.app).post('/api/auth/login').set('Origin', ORIGIN).set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
    expect(bad.body.ok).toBe(false);
  });

  it('unknown routes return a JSON 404 envelope', async () => {
    const res = await request(ctx.app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });
});

describe('profile update', () => {
  it('updates permitted fields and returns the DTO', async () => {
    const s = await register(ctx.app);
    const res = await as(ctx.app, s).put('/api/users/profile').send({ full_name: 'Ten Moi', biography: 'Xin chao', avatar_url: 'https://example.com/a.png' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ full_name: 'Ten Moi', biography: 'Xin chao', avatar_url: 'https://example.com/a.png' });
  });

  it('rejects role/status/email changes and non-https avatars', async () => {
    const s = await register(ctx.app);
    for (const body of [{ role: 'administrator' }, { status: 'active' }, { email: 'x@y.com' }, { is_active: true }]) {
      expect((await as(ctx.app, s).put('/api/users/profile').send(body)).status, JSON.stringify(body)).toBe(400);
    }
    expect((await as(ctx.app, s).put('/api/users/profile').send({ avatar_url: 'javascript:alert(1)' })).status).toBe(400);
    const row = await ctx.prisma.user.findUniqueOrThrow({ where: { id: s.profile.user_id } });
    expect(row.role).toBe('student');
  });

  it('refuses a username that is taken (case-insensitive)', async () => {
    const a = await register(ctx.app);
    const b = await register(ctx.app);
    const res = await as(ctx.app, b).put('/api/users/profile').send({ username: a.creds.username.toUpperCase() });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('username_taken');
  });
});

describe('health', () => {
  it('reports db up without leaking configuration', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
    expect(JSON.stringify(res.body)).not.toMatch(/postgres|password|ia_app/i);
  });
});

describe('persistence', () => {
  it('data and sessions survive a restart (fresh app + fresh DB connection)', async () => {
    const s = await register(ctx.app);
    const restarted = await createCtx();
    try {
      const me = await request(restarted.app).get('/api/auth/me').set('Cookie', s.cookie);
      expect(me.status).toBe(200);
      expect(me.body.data.profile.email).toBe(s.creds.email);
      const l = await login(restarted.app, s.creds.username);
      expect(l.profile.user_id).toBe(s.profile.user_id);
    } finally { await restarted.close(); }
  });
});
