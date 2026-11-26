/**
 * Creates a dedicated, non-superuser database OWNER (default ia_owner), transfers ownership of the
 * application database and its objects to it, and stores its URL in a gitignored env file.
 * Run once as the PostgreSQL superuser. The superuser credential is read from the environment only.
 *
 *   SUPER_PASSWORD=… PG_DB_NAME=immortal_academy OWNER_PASSWORD=<generated> OUT_ENV=.env.migrate npx tsx scripts/make-owner.ts
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Client } from 'pg';
import { buildDatabaseUrl } from '../src/config/database-url';

const need = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`${k} is required`); return v; };

(async () => {
  const host = process.env.PG_HOST || 'postgres.taikon.id.vn';
  const port = Number(process.env.PG_PORT || 5432);
  const dbName = need('PG_DB_NAME');
  const owner = process.env.OWNER_ROLE || 'ia_owner';
  const ownerPw = need('OWNER_PASSWORD');
  const ssl = (process.env.DB_SSL || 'disable') as 'disable' | 'require';
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(owner)) throw new Error('OWNER_ROLE must be a plain identifier');

  const c = new Client({ host, port, user: need('SUPER_USER'), password: need('SUPER_PASSWORD'), database: dbName, ssl: ssl === 'disable' ? false : { rejectUnauthorized: false } });
  await c.connect();
  try {
    const exists = await c.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [owner]);
    const quotedPw = await c.query('SELECT quote_literal($1) AS q', [ownerPw]);
    const pw = quotedPw.rows[0].q as string;
    if (!exists.rowCount) {
      await c.query(`CREATE ROLE "${owner}" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD ${pw}`);
    } else {
      await c.query(`ALTER ROLE "${owner}" LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION PASSWORD ${pw}`);
    }
    await c.query(`ALTER DATABASE "${dbName}" OWNER TO "${owner}"`);
    await c.query(`ALTER SCHEMA public OWNER TO "${owner}"`);
    const objs = await c.query("SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','S')");
    for (const o of objs.rows) {
      const type = o.relkind === 'S' ? 'SEQUENCE' : 'TABLE';
      await c.query(`ALTER ${type} public."${String(o.relname).replace(/"/g, '""')}" OWNER TO "${owner}"`);
    }
    // The restricted runtime role gets the same DML grants, now that ia_owner will create future objects.
    const app = process.env.APP_DB_USER || 'ia_app';
    await c.query(`GRANT USAGE ON SCHEMA public TO "${app}"`);
    await c.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "${app}"`);
    await c.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO "${app}"`);
    await c.query(`ALTER DEFAULT PRIVILEGES FOR ROLE "${owner}" IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "${app}"`);
    await c.query(`ALTER DEFAULT PRIVILEGES FOR ROLE "${owner}" IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO "${app}"`);
  } finally {
    await c.end();
  }

  const out = process.env.OUT_ENV || '.env.migrate';
  const url = buildDatabaseUrl({ host, port, name: dbName, user: owner, password: ownerPw, ssl });
  const lines = [
    '# Migration URL — dedicated non-superuser owner role. Used only by prisma migrate / provisioning.',
    `DIRECT_URL=${url}`,
    `OWNER_ROLE=${owner}`,
    `DB_SSL=${ssl}`
  ];
  if (existsSync(out)) {
    const kept = readFileSync(out, 'utf8').split(/\r?\n/).filter((l) => l && !/^(DIRECT_URL|OWNER_ROLE)=/.test(l) && !l.startsWith('# Migration URL'));
    writeFileSync(out, lines.concat(kept).join('\n') + '\n', { mode: 0o600 });
  } else {
    writeFileSync(out, lines.join('\n') + '\n', { mode: 0o600 });
  }
  console.log(`ownership transferred to "${owner}"; migration URL written to ${out} (not displayed)`);
})().catch((e) => { console.error('make-owner failed:', (e as Error).message); process.exit(1); });
