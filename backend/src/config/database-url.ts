export type DbSsl = 'disable' | 'require' | 'verify-full';

export interface DbParts {
  host: string;
  port: number;
  name: string;
  user: string;
  password: string;
  ssl?: DbSsl;
  sslCa?: string;
  poolMax?: number;
  poolTimeoutSec?: number;
}

/**
 * Build a Prisma PostgreSQL URL from discrete parts.
 * User and password are percent-encoded so special characters (@ : / ? # % space ...) survive.
 */
export function buildDatabaseUrl(p: DbParts): string {
  const auth = `${encodeURIComponent(p.user)}:${encodeURIComponent(p.password)}`;
  const params = new URLSearchParams();
  switch (p.ssl ?? 'disable') {
    case 'disable':
      params.set('sslmode', 'disable');
      break;
    case 'require':
      // encrypted channel, certificate chain not verified (libpq "require" semantics)
      params.set('sslmode', 'require');
      params.set('sslaccept', 'accept_invalid_certs');
      break;
    case 'verify-full':
      params.set('sslmode', 'require');
      params.set('sslaccept', 'strict');
      break;
  }
  if (p.sslCa) params.set('sslcert', p.sslCa); // Prisma's name for the server root CA file
  if (p.poolMax) params.set('connection_limit', String(p.poolMax));
  if (p.poolTimeoutSec !== undefined) params.set('pool_timeout', String(p.poolTimeoutSec));
  const host = p.host.includes(':') && !p.host.startsWith('[') ? `[${p.host}]` : p.host;
  return `postgresql://${auth}@${host}:${p.port}/${encodeURIComponent(p.name)}?${params.toString()}`;
}

/** Remove credentials from a URL for safe logging. */
export function redactDatabaseUrl(url: string): string {
  try {
    const u = new URL(url);
    return `${u.protocol}//${u.hostname}${u.port ? ':' + u.port : ''}${u.pathname}`;
  } catch {
    return '<invalid database url>';
  }
}
