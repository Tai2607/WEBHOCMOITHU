import '../src/config/load-env';
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { loadConfig } from '../src/config/env';
import { createPrisma } from '../src/db/prisma';
import { CliError, createAdmin } from './admin-core';

export function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const eq = a.indexOf('=');
    const key = (eq > 0 ? a.slice(2, eq) : a.slice(2)).trim();
    out[key] = eq > 0 ? a.slice(eq + 1) : argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : '';
  }
  return out;
}

/** Reads one line from stdin without echoing it. */
export function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    let muted = false;
    const output = new Writable({ write(chunk, _enc, cb) { if (!muted) process.stderr.write(chunk); cb(); } });
    const rl = readline.createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
    output.write(question);
    muted = true;
    rl.question('', (answer) => {
      muted = false;
      rl.close();
      process.stderr.write('\n');
      resolve(answer);
    });
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if ('password' in args) throw new CliError('Passwords are never accepted on the command line. Use ADMIN_PASSWORD or the prompt.');
  if (!args.email || !args.username || !args.name) {
    throw new CliError('Usage: npm run admin:create -- --email x@y.z --username name --name "Full Name"  (password via ADMIN_PASSWORD or prompt)');
  }
  let password = process.env.ADMIN_PASSWORD ?? '';
  if (!password) {
    password = await promptHidden('Password: ');
    const again = await promptHidden('Repeat password: ');
    if (password !== again) throw new CliError('Passwords do not match.');
  }
  const config = loadConfig();
  const prisma = createPrisma(config.databaseUrl);
  try {
    const u = await createAdmin(prisma, { email: args.email, username: args.username, fullName: args.name, password });
    console.log(`Administrator created: ${u.email} (${u.username}) id=${u.id}`);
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
