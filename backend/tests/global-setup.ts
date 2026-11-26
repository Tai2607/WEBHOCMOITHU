import { execFileSync } from 'node:child_process';
import { Client } from 'pg';
import { testUrls } from './test-env';

/** Prepares the real PostgreSQL test database: create, migrate (owner), grant the restricted app role. */
export default async function setup() {
  const t = testUrls();
  const admin = new Client({ connectionString: t.adminUrl });
  await admin.connect();
  try {
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [t.dbName]);
    if (!exists.rowCount) {
      try {
        await admin.query(`CREATE DATABASE "${t.dbName}"`);
      } catch (e) {
        if ((e as { code?: string }).code === '42501') {
          throw new Error(
            'The migration role cannot CREATE DATABASE. Set TEST_ADMIN_URL to a role allowed to create databases ' +
              '(superuser or managed-database admin) for the test run, or pre-create the test database.'
          );
        }
        throw e;
      }
    }
  } finally {
    await admin.end();
  }

  const role = t.appUser;
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(role)) throw new Error('TEST_DB_USER must be a plain identifier');

  // Migrations run as the Owner URL (no DDL on cluster roles).
  const env = { ...process.env, DATABASE_URL: t.owner, DIRECT_URL: t.owner };
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env, stdio: 'pipe' });

  // Grants only: the test database is owned by this role, so it may grant without ALTER ROLE (superuser-only).
  const db = new Client({ connectionString: t.owner });
  await db.connect();
  try {
    await db.query(`GRANT CONNECT ON DATABASE "${t.dbName}" TO "${role}"`);
    await db.query(`GRANT USAGE ON SCHEMA public TO "${role}"`);
    await db.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "${role}"`);
    await db.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO "${role}"`);
    await db.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "${role}"`);
    await db.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO "${role}"`);
  } finally {
    await db.end();
  }
}
