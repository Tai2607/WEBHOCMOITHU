import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, MSG } from '../utils/errors';

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(new AppError(404, 'not_found', 'Đường dẫn này không tồn tại.'));

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let status = 500;
  let code = 'internal_error';
  let message: string = MSG.internal_error;
  let fields: Record<string, string> | undefined;

  if (err instanceof AppError) {
    ({ status, code } = err);
    message = err.message;
    fields = err.fields;
  } else if (err && typeof err === 'object') {
    const e = err as { type?: string; status?: number; statusCode?: number };
    if (e.type === 'entity.too.large') {
      status = 413;
      code = 'payload_too_large';
      message = MSG.payload_too_large;
    } else if (e.type === 'entity.parse.failed') {
      status = 400;
      code = 'validation_error';
      message = 'Dữ liệu JSON gửi lên không hợp lệ.';
    }
  }

  if (status >= 500) {
    (req.log ?? req.deps?.log)?.error({ err, requestId: req.id }, 'unhandled error');
  }
  res.status(status).json({ ok: false, error: { code, message, ...(fields ? { fields } : {}) } });
};
