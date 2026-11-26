import { z } from 'zod';
import { emailField, fullNameField, passwordField, usernameField } from './common';

const confirmMatches = <T extends { password?: string; newPassword?: string; confirmPassword?: string }>(v: T, ctx: z.RefinementCtx) => {
  const pw = v.password ?? v.newPassword;
  if (v.confirmPassword !== undefined && v.confirmPassword !== pw) {
    ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Mật ấn nhắc lại chưa khớp.' });
  }
};

export const registerSchema = z
  .object({
    fullName: fullNameField,
    username: usernameField,
    email: emailField,
    password: passwordField,
    confirmPassword: z.string({ required_error: 'Hãy nhắc lại mật ấn.' }),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Cần chấp thuận học quy trước khi ghi danh.' }) }),
    remember: z.boolean().optional()
  })
  .strict()
  .superRefine(confirmMatches);

export const loginSchema = z
  .object({
    identifier: z.string({ required_error: 'Hãy nhập thư tín hoặc đạo hiệu.' }).trim().min(1, 'Hãy nhập thư tín hoặc đạo hiệu.').max(254),
    password: z.string({ required_error: 'Hãy nhập mật ấn.' }).min(1, 'Hãy nhập mật ấn.').max(256),
    remember: z.boolean().optional()
  })
  .strict();

export const forgotSchema = z.object({ email: emailField }).strict();

export const resetTokenSchema = z.object({ token: z.string().min(16).max(256) }).strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().min(16).max(256),
    password: passwordField,
    confirmPassword: z.string({ required_error: 'Hãy nhắc lại mật ấn.' })
  })
  .strict()
  .superRefine(confirmMatches);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Hãy nhập mật ấn hiện tại.').max(256),
    newPassword: passwordField
  })
  .strict();

export const usernameQuerySchema = z.object({ username: z.string().trim().toLowerCase().max(64) });

export type RegisterInput = z.infer<typeof registerSchema>;
