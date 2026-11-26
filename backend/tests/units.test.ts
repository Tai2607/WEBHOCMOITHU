import { describe, expect, it } from 'vitest';
import { checkPassword, hashPassword, verifyPassword } from '../src/utils/password';
import { buildDatabaseUrl, redactDatabaseUrl } from '../src/config/database-url';
import { loadConfig, ConfigError } from '../src/config/env';
import { addDays, daysBetween, dayKey } from '../src/utils/dates';
import { realmForExp } from '../src/domain/realms';
import { safeDbError } from '../src/db/prisma';

describe('password policy', () => {
  it.each([
    ['TuTien@2026x', true],
    ['Zbcdefg1', true],
    ['abcdefg1', false],
    ['ABCDEFG1', false],
    ['Abcdefgh', false],
    ['Ab1', false],
    ['Password1', false],
    ['Aaaaa1111b', false],
    ['Qwerty123A', false],
    ['A1' + 'b'.repeat(127), false]
  ])('%s -> %s', (pw, valid) => expect(checkPassword(pw).valid).toBe(valid));

  it('hashes with argon2id and verifies; rejects garbage hashes without throwing', async () => {
    const h = await hashPassword('TuTien@2026x');
    expect(h.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(h, 'TuTien@2026x')).toBe(true);
    expect(await verifyPassword(h, 'nope')).toBe(false);
    expect(await verifyPassword('not-a-hash', 'x')).toBe(false);
  });
});

describe('database URL builder', () => {
  const nasty = 'p@ss:w/rd?#%&= +é';
  it('percent-encodes credentials so special characters round-trip', () => {
    const url = buildDatabaseUrl({ host: 'postgres.taikon.id.vn', port: 5432, name: 'ia', user: 'app user', password: nasty, ssl: 'require' });
    const u = new URL(url);
    expect(u.hostname).toBe('postgres.taikon.id.vn');
    expect(u.port).toBe('5432');
    expect(decodeURIComponent(u.username)).toBe('app user');
    expect(decodeURIComponent(u.password)).toBe(nasty);
    expect(u.pathname).toBe('/ia');
    expect(u.searchParams.get('sslmode')).toBe('require');
  });

  it('maps SSL modes and pool size', () => {
    const base = { host: 'h', port: 5432, name: 'd', user: 'u', password: 'p' };
    expect(new URL(buildDatabaseUrl({ ...base, ssl: 'disable' })).searchParams.get('sslmode')).toBe('disable');
    const strict = new URL(buildDatabaseUrl({ ...base, ssl: 'verify-full', poolMax: 7 }));
    expect(strict.searchParams.get('sslaccept')).toBe('strict');
    expect(strict.searchParams.get('connection_limit')).toBe('7');
  });

  it('never exposes the password when redacting or reporting errors', () => {
    const url = buildDatabaseUrl({ host: 'h', port: 5432, name: 'd', user: 'u', password: nasty });
    expect(redactDatabaseUrl(url)).toBe('postgresql://h:5432/d');
    const msg = safeDbError(new Error(`auth failed for ${url} password ${nasty}`), url);
    expect(msg).not.toContain(nasty);
    expect(msg).not.toContain(encodeURIComponent(nasty));
  });

  it('config builds the URL from DB_* parts, or fails safely in production when missing', () => {
    const cfg = loadConfig({ NODE_ENV: 'development', DB_HOST: 'h', DB_NAME: 'd', DB_USER: 'u', DB_PASSWORD: nasty } as NodeJS.ProcessEnv);
    expect(decodeURIComponent(new URL(cfg.databaseUrl).password)).toBe(nasty);
    expect(() => loadConfig({ NODE_ENV: 'production' } as NodeJS.ProcessEnv)).toThrow(ConfigError);
    expect(() => loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://u:p@h/d', CORS_ORIGINS: 'https://a.example' } as NodeJS.ProcessEnv)).toThrow(/CSRF_SECRET/);
    expect(() => loadConfig({ NODE_ENV: 'development', DATABASE_URL: 'postgresql://u:p@h/d', CORS_ORIGINS: '*' } as NodeJS.ProcessEnv)).toThrow(/CORS/);
  });
});

describe('domain helpers', () => {
  it('realm thresholds', () => {
    expect(realmForExp(0).id).toBe(1);
    expect(realmForExp(1199).id).toBe(1);
    expect(realmForExp(1200).id).toBe(2);
    expect(realmForExp(10_000_000).id).toBe(10);
  });

  it('day keys honour the configured timezone', () => {
    const t = new Date('2026-11-22T20:00:00Z');
    expect(dayKey(t, 'Asia/Ho_Chi_Minh')).toBe('2026-11-23');
    expect(dayKey(t, 'UTC')).toBe('2026-11-22');
    expect(daysBetween('2026-11-22', '2026-11-23')).toBe(1);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
