import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, STRONG, as, createCtx, register, resetDb, type TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createCtx(); });
afterAll(async () => { await ctx.close(); });
beforeEach(async () => { await resetDb(ctx.prisma); ctx.mails.length = 0; });

const post = (url: string, body: unknown) => request(ctx.app).post(url).set('Origin', ORIGIN).send(body as object);
const tokenFromMail = () => /#\/reset\?token=([a-f0-9]{64})/.exec(ctx.mails.at(-1)?.text ?? '')?.[1] ?? '';
const NEW_PW = 'MatAnMoi@2027';

describe('forgot / reset password', () => {
  it('answers identically for registered and unknown emails, and only mails the real one', async () => {
    const s = await register(ctx.app);
    const known = await post('/api/auth/forgot-password', { email: s.creds.email });
    const unknown = await post('/api/auth/forgot-password', { email: 'ghost@example.com' });
    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    expect(ctx.mails).toHaveLength(1);
    expect(ctx.mails[0].to).toBe(s.creds.email);
    expect(ctx.mails[0].text).toContain('http://localhost:5173/#/reset?token=');
  });

  it('stores only a hash of the token', async () => {
    const s = await register(ctx.app);
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const token = tokenFromMail();
    const rows = await ctx.prisma.passwordResetToken.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).not.toBe(token);
    expect(rows[0].tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('resets the password once, rehashes it, kills every session, and rejects reuse', async () => {
    const s = await register(ctx.app);
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const token = tokenFromMail();
    expect((await post('/api/auth/reset-token/verify', { token })).body.data.valid).toBe(true);

    const res = await post('/api/auth/reset-password', { token, password: NEW_PW, confirmPassword: NEW_PW });
    expect(res.status).toBe(200);
    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', s.cookie)).status).toBe(401);
    expect((await post('/api/auth/login', { identifier: s.creds.email, password: STRONG })).status).toBe(401);
    expect((await post('/api/auth/login', { identifier: s.creds.email, password: NEW_PW })).status).toBe(200);

    const reuse = await post('/api/auth/reset-password', { token, password: 'Another@2028xx', confirmPassword: 'Another@2028xx' });
    expect(reuse.status).toBe(400);
    expect(reuse.body.error.code).toBe('invalid_token');
    expect((await post('/api/auth/reset-token/verify', { token })).body.data.valid).toBe(false);
  });

  it('rejects an expired token', async () => {
    const s = await register(ctx.app);
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const token = tokenFromMail();
    await ctx.prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    const res = await post('/api/auth/reset-password', { token, password: NEW_PW, confirmPassword: NEW_PW });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('expired_token');
    expect((await post('/api/auth/reset-token/verify', { token })).body.data.valid).toBe(false);
  });

  it('rejects unknown tokens, weak passwords and mismatched confirmation; a weak attempt does not burn the token', async () => {
    const s = await register(ctx.app);
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const token = tokenFromMail();
    expect((await post('/api/auth/reset-password', { token: 'f'.repeat(64), password: NEW_PW, confirmPassword: NEW_PW })).body.error.code).toBe('invalid_token');
    expect((await post('/api/auth/reset-password', { token, password: 'weakpass', confirmPassword: 'weakpass' })).status).toBe(400);
    expect((await post('/api/auth/reset-password', { token, password: NEW_PW, confirmPassword: 'Nope@2027xxxx' })).status).toBe(400);
    expect((await post('/api/auth/reset-password', { token, password: NEW_PW, confirmPassword: NEW_PW })).status).toBe(200);
  });

  it('a newer request invalidates the older link', async () => {
    const s = await register(ctx.app);
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const first = tokenFromMail();
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const second = tokenFromMail();
    expect(first).not.toBe(second);
    expect((await post('/api/auth/reset-token/verify', { token: first })).body.data.valid).toBe(false);
    expect((await post('/api/auth/reset-token/verify', { token: second })).body.data.valid).toBe(true);
  });

  it('only one of two simultaneous resets with the same token wins', async () => {
    const s = await register(ctx.app);
    await post('/api/auth/forgot-password', { email: s.creds.email });
    const token = tokenFromMail();
    const rs = await Promise.all([
      post('/api/auth/reset-password', { token, password: NEW_PW, confirmPassword: NEW_PW }),
      post('/api/auth/reset-password', { token, password: 'Second@2028xx', confirmPassword: 'Second@2028xx' })
    ]);
    expect(rs.map((r) => r.status).sort()).toEqual([200, 400]);
  });
});

describe('change password', () => {
  it('requires the current password and invalidates other sessions only', async () => {
    const s = await register(ctx.app);
    const other = await post('/api/auth/login', { identifier: s.creds.email, password: STRONG });
    const otherCookie = (other.headers['set-cookie'] as unknown as string[])[0].split(';')[0];

    const wrong = await as(ctx.app, s).post('/api/auth/change-password').send({ currentPassword: 'Wrong@2026pass', newPassword: NEW_PW });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.code).toBe('invalid_credentials');

    expect((await as(ctx.app, s).post('/api/auth/change-password').send({ currentPassword: STRONG, newPassword: 'weak' })).status).toBe(400);
    expect((await as(ctx.app, s).post('/api/auth/change-password').send({ currentPassword: STRONG, newPassword: NEW_PW })).status).toBe(200);

    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', s.cookie)).status).toBe(200);
    expect((await request(ctx.app).get('/api/auth/me').set('Cookie', otherCookie)).status).toBe(401);
    expect((await post('/api/auth/login', { identifier: s.creds.email, password: NEW_PW })).status).toBe(200);
  });
});

describe('rate limiting', () => {
  it('throttles repeated failed logins with a 429 envelope', async () => {
    const limited = await createCtx({ RL_LOGIN_MAX: '3', RL_LOGIN_WINDOW_MIN: '5' });
    try {
      const attempt = () => request(limited.app).post('/api/auth/login').set('Origin', ORIGIN).send({ identifier: 'someone', password: 'Wrong@2026pass' });
      const codes: number[] = [];
      for (let i = 0; i < 5; i++) codes.push((await attempt()).status);
      expect(codes.slice(0, 3)).toEqual([401, 401, 401]);
      expect(codes.slice(3)).toEqual([429, 429]);
      const last = await attempt();
      expect(last.body).toMatchObject({ ok: false, error: { code: 'rate_limited' } });
    } finally { await limited.close(); }
  });

  it('throttles registration and forgot-password per window', async () => {
    const limited = await createCtx({ RL_REGISTER_MAX: '2', RL_FORGOT_MAX: '2' });
    try {
      const reg = () => request(limited.app).post('/api/auth/register').set('Origin', ORIGIN).send({});
      expect([(await reg()).status, (await reg()).status, (await reg()).status]).toEqual([400, 400, 429]);
      const forgot = () => request(limited.app).post('/api/auth/forgot-password').set('Origin', ORIGIN).send({ email: 'a@example.com' });
      expect([(await forgot()).status, (await forgot()).status, (await forgot()).status]).toEqual([200, 200, 429]);
    } finally { await limited.close(); }
  });
});
