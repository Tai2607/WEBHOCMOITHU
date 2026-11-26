export const MSG = {
  invalid_credentials: 'Thư tín / đạo hiệu hoặc mật ấn không đúng.',
  email_taken: 'Thư tín này đã có người ghi danh.',
  username_taken: 'Đạo hiệu này đã có người dùng.',
  weak_password: 'Mật ấn quá yếu: cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số.',
  suspended: 'Tài khoản này đã bị phong ấn. Hãy liên hệ trưởng lão.',
  unauthenticated: 'Phiên đã hết hạn. Vui lòng đăng nhập lại.',
  forbidden_admin: 'Chỉ trưởng lão quản trị mới được dùng chức năng này.',
  forbidden: 'Ngươi không có quyền thực hiện thao tác này.',
  rate_limited: 'Quá nhiều lần thử. Hãy đợi một lát rồi tiếp tục.',
  invalid_token: 'Liên kết hồi phục không hợp lệ hoặc đã được dùng.',
  expired_token: 'Liên kết hồi phục đã hết hạn. Hãy xin thư mới.',
  last_admin: 'Học viện phải còn ít nhất một trưởng lão quản trị.',
  self_demote: 'Không thể tự tước quyền của chính mình.',
  csrf_failed: 'Yêu cầu bị từ chối vì không xác thực được nguồn gửi. Hãy tải lại trang.',
  not_found: 'Không tìm thấy mục được yêu cầu.',
  validation_error: 'Dữ liệu gửi lên chưa hợp lệ.',
  internal_error: 'Linh trận gặp sự cố. Hãy thử lại sau ít phút.',
  payload_too_large: 'Dữ liệu gửi lên quá lớn.'
} as const;

export type ErrorCode = keyof typeof MSG | (string & {});

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: ErrorCode,
    message?: string,
    public readonly fields?: Record<string, string>
  ) {
    super(message ?? (MSG as Record<string, string>)[code] ?? code);
  }
}

export const E = {
  unauthenticated: () => new AppError(401, 'unauthenticated'),
  forbidden: (code: ErrorCode = 'forbidden') => new AppError(403, code),
  notFound: (message?: string) => new AppError(404, 'not_found', message),
  invalidCredentials: () => new AppError(401, 'invalid_credentials'),
  validation: (fields: Record<string, string>, message?: string) => new AppError(400, 'validation_error', message, fields),
  conflict: (code: 'email_taken' | 'username_taken', field: string) =>
    new AppError(409, code, undefined, { [field]: (MSG as Record<string, string>)[code] })
};
