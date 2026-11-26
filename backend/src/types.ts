import type { Logger } from 'pino';
import type { PrismaClient, User, UserSession } from '@prisma/client';
import type { AppConfig } from './config/env';
import type { Mailer } from './services/mailer';

export interface Deps {
  config: AppConfig;
  prisma: PrismaClient;
  mailer: Mailer;
  log: Logger;
  /** Test seam: runs inside the register transaction after the rows are created. */
  onRegisterTx?: (tx: unknown) => Promise<void>;
}

export interface AuthContext {
  user: User;
  session: UserSession;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
    deps: Deps;
  }
}
