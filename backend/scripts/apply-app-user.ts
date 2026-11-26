/**
 * Applies prisma/sql/create-app-user.sql using the OWNER/migration URL.
 * env: APP_DB_PASSWORD (required), APP_DB_USER (default ia_app), DIRECT_URL | MIGRATE_DATABASE_URL | DB_MIGRATE_* | DATABASE_URL (owner)
 */
import '../src/config/load-env';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';

const ident = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;

async function main() {
  const url = process.env.DIRECT_URL || process.env.MIGRATE_DATABASE_URL;
  if (!url) throw new Error('Set DIRECT_URL or MIGRATE_DATABASE_URL (owner credentials) to apply the app-user script.');
  const role = process.env.APP_DB_USER || 'ia_app';
  const password = process.env.APP_DB_PASSWORD;
  if (!password) throw new Error('APP_DB_PASSWORD is required.');
  if (!ident.test(role)) throw new Error('APP_DB_USER must be a plain identifier.');
  const u = new URL(url);
  const dbName = decodeURIComponent(u.pathname.slice(1));
  if (!ident.test(dbName)) throw new Error('Database name must be a plain identifier.');
  // inside a '...' literal in plpgsql: double the single quotes; $ is safe because we use $do$ tags
  const pw = password.replace(/'/g, "''");
  if (pw.includes('$do$')) throw new Error('Password must not contain "$do$".');

  const sql = readFileSync(join(__dirname, '..', 'prisma', 'sql', 'create-app-user.sql'), 'utf8')
    .replace(/\{\{APP_ROLE\}\}/g, role)
    .replace(/\{\{DB_NAME\}\}/g, dbName)
    .replace(/\{\{APP_PASSWORD\}\}/g, () => pw);

  const sslmode = u.searchParams.get('sslmode');
  const client = new Client({
    host: u.hostname,
    port: u.port ? Number(u.port) : 5432,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: dbName,
    ssl: sslmode && sslmode !== 'disable' ? { rejectUnauthorized: u.searchParams.get('sslaccept') !== 'accept_invalid_certs' } : false
  });
  await client.connect();
  try {
    await client.query(sql); // simple protocol: multiple statements allowed
    console.log(`Role "${role}" ready on database "${dbName}".`);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error('db:app-user failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
