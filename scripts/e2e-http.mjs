#!/usr/bin/env node
/* Kiểm thử end-to-end qua HTTP thật, tương đương các bước trình duyệt làm.
   Yêu cầu: backend đang chạy với giới hạn rate-limit nới rộng cho kiểm thử, ví dụ:
     cd backend && RL_REGISTER_MAX=1000 RL_LOGIN_MAX=1000 RL_FORGOT_MAX=1000 npm run dev
   Dùng: node scripts/e2e-http.mjs   (API/ORIGIN có thể đặt qua biến môi trường) */
const API = (process.env.API || 'http://localhost:4000/api').replace(/\/$/, '');
const ORIGIN = process.env.ORIGIN || 'http://localhost:5173';
const results = [];
const check = (name, ok, extra = '') => { results.push([name, ok]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + extra}`); };

class Browser {
  cookie = ''; csrf = '';
  async call(method, path, body, { csrf = true } = {}) {
    const headers = { Origin: ORIGIN, Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.cookie) headers.Cookie = this.cookie;
    if (csrf && this.csrf && method !== 'GET') headers['X-CSRF-Token'] = this.csrf;
    const res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      if (c.startsWith('ia_session=')) { const v = c.split(';')[0]; this.cookie = /=$/.test(v) ? '' : v; }
    }
    const json = await res.json().catch(() => null);
    if (json?.data?.csrfToken) this.csrf = json.data.csrfToken;
    return { status: res.status, body: json, setCookie: res.headers.getSetCookie?.() ?? [] };
  }
}

const n = Date.now().toString(36).slice(-6);
const creds = { fullName: 'Kiem Thu ' + n, username: 'e2e_' + n, email: `e2e.${n}@example.com`, password: 'TuTien@2026x', confirmPassword: 'TuTien@2026x', acceptTerms: true, remember: true };

const b = new Browser();
let r = await b.call('POST', '/auth/register', creds);
check('register', r.status === 201 && r.body.data.profile.role === 'student', JSON.stringify(r.body));
check('session cookie HttpOnly + SameSite', r.setCookie.some((c) => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c)));
check('no password material in responses', !/password|argon2/i.test(JSON.stringify(r.body)));

const other = new Browser();
r = await other.call('POST', '/auth/register', { ...creds, username: 'e2e_b_' + n });
check('duplicate email rejected', r.status === 409 && r.body.error.code === 'email_taken');
r = await other.call('POST', '/auth/register', { ...creds, email: `b.${n}@example.com`, username: creds.username.toUpperCase() });
check('duplicate username rejected (case-insensitive)', r.status === 409 && r.body.error.code === 'username_taken');
r = await other.call('POST', '/auth/register', { ...creds, email: `w.${n}@example.com`, username: 'e2e_w' + n, password: 'weakpass', confirmPassword: 'weakpass' });
check('weak password rejected', r.status === 400 && !!r.body.error.fields.password);
r = await other.call('POST', '/auth/register', { ...creds, email: `m.${n}@example.com`, username: 'e2e_m' + n, confirmPassword: 'Different@2026' });
check('confirm mismatch rejected', r.status === 400 && !!r.body.error.fields.confirmPassword);
r = await other.call('POST', '/auth/register', { ...creds, email: `t.${n}@example.com`, username: 'e2e_t' + n, acceptTerms: false });
check('terms required', r.status === 400 && !!r.body.error.fields.acceptTerms);
r = await other.call('POST', '/auth/register', { ...creds, email: `a.${n}@example.com`, username: 'e2e_a' + n, role: 'administrator' });
check('self-assigned admin rejected', r.status === 400);

r = await b.call('GET', '/auth/me');
check('session restored from cookie', r.status === 200 && r.body.data.profile.username === creds.username);
check('login by email', (await new Browser().call('POST', '/auth/login', { identifier: creds.email, password: creds.password })).status === 200);
check('login by username', (await new Browser().call('POST', '/auth/login', { identifier: creds.username, password: creds.password })).status === 200);
r = await new Browser().call('POST', '/auth/login', { identifier: creds.email, password: 'Wrong@2026pass' });
check('bad credentials rejected', r.status === 401 && r.body.error.code === 'invalid_credentials');
check('anonymous blocked', (await new Browser().call('GET', '/users/profile')).status === 401);
check('student blocked from admin API', (await b.call('GET', '/admin/users')).status === 403);
check('student cannot change own role', (await b.call('PUT', '/users/profile', { role: 'administrator' })).status === 400);

r = await b.call('POST', '/progress', { lessonId: 'l01', completionStatus: true });
const exp1 = r.body.data.profile.current_exp;
check('lesson progress saved', r.status === 200 && r.body.data.profile.lessons.includes('l01'));
r = await b.call('POST', '/progress/study', { minutes: 25 });
check('study session saved', r.status === 200 && r.body.data.profile.total_study_time === 25 && r.body.data.profile.current_exp === exp1 + 275);
check('CSRF required on writes', (await b.call('PUT', '/users/profile', { full_name: 'X Y' }, { csrf: false })).status === 403);

r = await b.call('GET', '/admin/reports?type=users&format=csv');
check('student cannot export', r.status === 403);
r = await b.call('POST', '/auth/logout', {});
check('logout', r.status === 200);

const failed = results.filter(([, ok]) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} passed  (account: ${creds.username})`);
process.exit(failed ? 1 : 0);
