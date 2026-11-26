import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';
import type { Deps } from './types';
import { attachDeps, buildLimiters, csrfGuard, loadSession, originGuard } from './middleware/security';
import { errorHandler, notFoundHandler } from './middleware/error';
import { authRoutes } from './routes/auth.routes';
import { usersRoutes } from './routes/users.routes';
import { publicRoutes } from './routes/public.routes';
import { registerDomainRoutes } from './routes/domain';

export function createApp(deps: Deps): Express {
  const { config } = deps;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use(
    pinoHttp({
      logger: deps.log,
      genReqId: (req) => (req.headers['x-request-id'] as string) || randomUUID(),
      redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
      serializers: {
        req: (r) => ({ id: r.id, method: r.method, url: String(r.url).split('?')[0] }),
        res: (r) => ({ statusCode: r.statusCode })
      },
      autoLogging: config.env !== 'test'
    })
  );
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }, crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || config.corsOrigins.includes(origin.replace(/\/$/, ''))),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Request-Id'],
      maxAge: 600
    })
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use(attachDeps(deps));

  const rl = buildLimiters(deps);
  const api = express.Router();
  api.use(rl.global);
  api.use(originGuard(deps));
  api.use(loadSession(deps));
  api.use(csrfGuard(deps));
  api.use('/auth', authRoutes(deps, rl));
  api.use('/users', usersRoutes(deps));
  registerDomainRoutes(api, deps);
  api.use(publicRoutes(deps));
  api.use(notFoundHandler);

  app.use('/api', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
