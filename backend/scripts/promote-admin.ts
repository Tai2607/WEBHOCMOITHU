import '../src/config/load-env';
import { loadConfig } from '../src/config/env';
import { createPrisma } from '../src/db/prisma';
import { CliError, promoteAdmin } from './admin-core';

function emailArg(argv: string[]): string {
  const i = argv.findIndex((a) => a === '--email' || a.startsWith('--email='));
  if (i < 0) return '';
  return argv[i].includes('=') ? argv[i].slice(argv[i].indexOf('=') + 1) : argv[i + 1] ?? '';
}

async function main(): Promise<void> {
  const email = emailArg(process.argv.slice(2));
  if (!email) throw new CliError('Usage: npm run admin:promote -- --email x@y.z');
  const config = loadConfig();
  const prisma = createPrisma(config.databaseUrl);
  try {
    const r = await promoteAdmin(prisma, email);
    console.log(r.changed ? `Promoted to administrator: ${r.email} (${r.username})` : `Already an administrator: ${r.email} (${r.username})`);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e instanceof CliError ? `Error: ${e.message}` : `Error: ${e instanceof Error ? e.name : 'unexpected failure'} (details hidden to avoid leaking secrets)`);
    process.exitCode = 1;
  });
}
