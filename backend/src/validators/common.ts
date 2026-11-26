import { z } from 'zod';
import { MSG } from '../utils/errors';
import { PASSWORD_MAX, checkPassword } from '../utils/password';

export const emailField = z
  .string({ required_error: 'Hãy nhập thư tín.' })
  .trim()
  .toLowerCase()
  .max(254, 'Thư tín quá dài.')
  .email('Thư tín chưa đúng dạng ten@mien.com');

export const usernameField = z
  .string({ required_error: 'Hãy nhập đạo hiệu.' })
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, 'Đạo hiệu chỉ gồm 3–20 ký tự chữ, số hoặc gạch dưới.');

export const fullNameField = z
  .string({ required_error: 'Hãy nhập danh tính.' })
  .trim()
  .min(2, 'Danh tính cần ít nhất 2 ký tự.')
  .max(80, 'Danh tính tối đa 80 ký tự.');

export const passwordField = z
  .string({ required_error: 'Hãy nhập mật ấn.' })
  .max(PASSWORD_MAX, `Mật ấn tối đa ${PASSWORD_MAX} ký tự.`)
  .refine((v) => checkPassword(v).valid, MSG.weak_password);

export const uuidField = z.string().uuid('Mã không hợp lệ.');
