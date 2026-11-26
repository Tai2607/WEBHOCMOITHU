import { PrismaClient } from '@prisma/client';
import { redactDatabaseUrl } from '../config/database-url';

export type Db = PrismaClient;
export type Tx = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

export function createPrisma(databaseUrl: string): PrismaClient {
  return new PrismaClient({ datasourceUrl: databaseUrl, log: [{ emit: 'stdout', level: 'error' }] });
}

/** Strip anything that looks like credentials from an error message. */
export function safeDbError(e: unknown, databaseUrl: string): string {
  let msg = e instanceof Error ? e.message : String(e);
  try {
    const u = new URL(databaseUrl);
    for (const secret of [u.password, decodeURIComponent(u.password)]) if (secret) msg = msg.split(secret).join('***');
  } catch {
    /* ignore */
  }
  msg = msg.replace(/postgres(ql)?:\/\/[^\s'"]+/gi, (m) => redactDatabaseUrl(m));
  return msg.split('\n').filter(Boolean).slice(-3).join(' | ');
}

export async function connectWithRetry(
  prisma: PrismaClient,
  opts: { retries: number; databaseUrl: string; log: (m: string) => void }
): Promise<void> {
  let delay = 500;
  for (let attempt = 1; ; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return;
    } catch (e) {
      const reason = safeDbError(e, opts.databaseUrl);
      if (attempt >= opts.retries) {
        throw new Error(`Cannot reach PostgreSQL at ${redactDatabaseUrl(opts.databaseUrl)} after ${attempt} attempts: ${reason}`);
      }
      opts.log(`Database not reachable (attempt ${attempt}/${opts.retries}): ${reason}. Retrying in ${delay}ms`);
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 2, 8000);
    }
  }
}

export async function dbIsUp(prisma: PrismaClient): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
