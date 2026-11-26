import { Router } from 'express';
import type { Deps } from '../types';
import { buildLimiters, parsed, requireAuth, validate } from '../middleware/security';
import {
  changePasswordSchema, forgotSchema, loginSchema, registerSchema, resetPasswordSchema, resetTokenSchema, usernameQuerySchema,
  type RegisterInput
} from '../validators/auth';
import * as auth from '../services/auth.service';
import { clearSessionCookie, deleteSession } from '../services/session.service';

export function authRoutes(deps: Deps, rl: ReturnType<typeof buildLimiters>): Router {
  const r = Router();
  const ok = (data: unknown) => ({ ok: true, data });
  const GENERIC = 'Nếu thư tín này đã ghi danh, một liên kết hồi phục sẽ được gửi tới hộp thư trong ít phút.';

  r.post('/register', rl.register, validate(registerSchema), async (req, res, next) => {
    try {
      res.status(201).json(ok(await auth.register(deps, req, res, parsed<RegisterInput>(req))));
    } catch (e) { next(e); }
  });

  r.post('/login', rl.loginIp, rl.login, validate(loginSchema), async (req, res, next) => {
    try {
      res.json(ok(await auth.login(deps, req, res, parsed(req))));
    } catch (e) { next(e); }
  });

  r.post('/logout', async (req, res, next) => {
    try {
      if (req.auth) await deleteSession(deps, req.auth.session.id);
      clearSessionCookie(deps, res);
      res.json(ok({}));
    } catch (e) { next(e); }
  });

  r.get('/me', requireAuth, async (req, res, next) => {
    try {
      const { user, session } = req.auth!;
      res.json(ok(await auth.sessionPayload(deps, user.id, session.id, session.expiresAt)));
    } catch (e) { next(e); }
  });

  r.get('/username-available', rl.username, validate(usernameQuerySchema, 'query'), async (req, res, next) => {
    try {
      res.json(ok(await auth.usernameAvailable(deps, parsed<{ username: string }>(req, 'query').username)));
    } catch (e) { next(e); }
  });

  r.post('/forgot-password', rl.forgot, validate(forgotSchema), rl.forgotEmail, async (req, res, next) => {
    try {
      await auth.forgotPassword(deps, parsed<{ email: string }>(req).email);
      res.json(ok({ message: GENERIC }));
    } catch (e) { next(e); }
  });

  r.post('/reset-token/verify', rl.forgot, validate(resetTokenSchema), async (req, res, next) => {
    try {
      res.json(ok({ valid: await auth.verifyResetToken(deps, parsed<{ token: string }>(req).token) }));
    } catch (e) { next(e); }
  });

  r.post('/reset-password', rl.forgot, validate(resetPasswordSchema), async (req, res, next) => {
    try {
      const b = parsed<{ token: string; password: string }>(req);
      await auth.resetPassword(deps, b.token, b.password);
      res.json(ok({}));
    } catch (e) { next(e); }
  });

  r.post('/change-password', requireAuth, validate(changePasswordSchema), async (req, res, next) => {
    try {
      const b = parsed<{ currentPassword: string; newPassword: string }>(req);
      await auth.changePassword(deps, req.auth!.user.id, req.auth!.session.id, b.currentPassword, b.newPassword);
      res.json(ok({}));
    } catch (e) { next(e); }
  });

  return r;
}
