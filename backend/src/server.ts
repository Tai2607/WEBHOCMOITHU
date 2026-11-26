import './config/load-env';
import pino from 'pino';
import { loadConfig, ConfigError } from './config/env';
import { redactDatabaseUrl } from './config/database-url';
import { connectWithRetry, createPrisma } from './db/prisma';
import { createMailer } from './services/mailer';
import { createApp } from './app';

async function main() {
  let config;
  try {
    config = loadConfig();
  } catch (e) {
    console.error(e instanceof ConfigError ? e.message : e);
    process.exit(1);
  }
  const log = pino({ level: config.logLevel, redact: ['*.password', '*.passwordHash', 'req.headers.cookie'] });
  const prisma = createPrisma(config.databaseUrl);

  try {
    await connectWithRetry(prisma, { retries: config.dbConnectRetries, databaseUrl: config.databaseUrl, log: (m) => log.warn(m) });
    log.info(`PostgreSQL connection verified (${redactDatabaseUrl(config.databaseUrl)})`);
  } catch (e) {
    log.error((e as Error).message);
    await prisma.$disconnect().catch(() => undefined);
    process.exit(1);
  }

  const app = createApp({ config, prisma, mailer: createMailer(config, log), log });
  const server = app.listen(config.port, () => log.info(`IMMORTAL ACADEMY API listening on :${config.port} (${config.env})`));

  let closing = false;
  const shutdown = (signal: string) => {
    if (closing) return;
    closing = true;
    log.info(`${signal} received, shutting down`);
    const force = setTimeout(() => process.exit(1), 10_000);
    force.unref();
    server.close(async () => {
      await prisma.$disconnect().catch(() => undefined);
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

void main();
