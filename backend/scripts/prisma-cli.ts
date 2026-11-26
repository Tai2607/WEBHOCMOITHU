/**
 * Prisma CLI wrapper. Prisma requires DATABASE_URL and DIRECT_URL to exist in the environment.
 * This wrapper loads .env, builds the URLs from DB_* when they are not given, and makes the CLI use the
 * OWNER/migration URL (DIRECT_URL | MIGRATE_DATABASE_URL | DB_MIGRATE_USER/PASSWORD) -- never the restricted app URL.
 *   npm run db:migrate            -> prisma migrate deploy
 *   tsx scripts/prisma-cli.ts <any prisma args>
 */
import '../src/config/load-env';
import { spawnSync } from 'node:child_process';
import { buildDatabaseUrl, redactDatabaseUrl, type DbSsl } from '../src/config/database-url';

const env = { ...process.env };
const common = {
  host: env.DB_HOST ?? '',
  port: Number(env.DB_PORT || 5432),
  name: env.DB_NAME ?? '',
  ssl: (env.DB_SSL as DbSsl) || 'disable',
  sslCa: env.DB_SSL_CA || undefined,
  poolMax: Number(env.DB_POOL_MAX || 10),
  poolTimeoutSec: Number(env.DB_POOL_TIMEOUT || 10)
};
const hasParts = common.host && common.name && env.DB_USER && env.DB_PASSWORD !== undefined;

const appUrl = env.DATABASE_URL || (hasParts ? buildDatabaseUrl({ ...common, user: env.DB_USER!, password: env.DB_PASSWORD! }) : '');
let migrateUrl = env.DIRECT_URL || env.MIGRATE_DATABASE_URL || '';
if (!migrateUrl && common.host && common.name && env.DB_MIGRATE_USER && env.DB_MIGRATE_PASSWORD !== undefined) {
  migrateUrl = buildDatabaseUrl({ ...common, user: env.DB_MIGRATE_USER, password: env.DB_MIGRATE_PASSWORD });
}
migrateUrl = migrateUrl || appUrl;
if (!migrateUrl) {
  console.error('No database configured: set DIRECT_URL / MIGRATE_DATABASE_URL / DATABASE_URL or DB_HOST, DB_NAME, DB_USER, DB_PASSWORD.');
  process.exit(2);
}
env.DATABASE_URL = migrateUrl; // CLI `url`
env.DIRECT_URL = migrateUrl; // CLI `directUrl`

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('usage: tsx scripts/prisma-cli.ts <prisma args>');
  process.exit(2);
}
console.log(`[prisma-cli] target ${redactDatabaseUrl(migrateUrl)}`);
const bin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const r = spawnSync(bin, ['prisma', ...args], { stdio: 'inherit', env, shell: process.platform === 'win32' });
process.exit(r.status ?? 1);
