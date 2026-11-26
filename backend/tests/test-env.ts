import '../src/config/load-env';
import { buildDatabaseUrl } from '../src/config/database-url';

export function testUrls() {
  const owner = process.env.TEST_DIRECT_URL || process.env.DIRECT_URL;
  if (!owner) throw new Error('Set DIRECT_URL (owner connection) so tests can prepare the test database.');
  /* Optional: a role allowed to CREATE DATABASE (superuser/managed-db admin). Needed only when the test
     database does not exist yet; the migrations themselves still run as the owner URL. */
  const adminUrl = process.env.TEST_ADMIN_URL || owner;
  const base = new URL(owner);
  const dbName = process.env.TEST_DB_NAME || 'immortal_academy_test';
  const ownerAdmin = new URL(base.toString());
  ownerAdmin.pathname = '/postgres';
  base.pathname = `/${dbName}`;
  const appUser = process.env.TEST_DB_USER || 'ia_app';
  const appPassword = process.env.TEST_DB_PASSWORD || process.env.APP_DB_PASSWORD || 'devapp';
  const app = buildDatabaseUrl({
    host: base.hostname,
    port: Number(base.port || 5432),
    name: dbName,
    user: appUser,
    password: appPassword,
    ssl: 'disable',
    poolMax: 5
  });
  return { owner: base.toString(), ownerAdmin: ownerAdmin.toString(), adminUrl, app, dbName, appUser, appPassword };
}
