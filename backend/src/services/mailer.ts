import nodemailer from 'nodemailer';
import type { Logger } from 'pino';
import type { AppConfig } from '../config/env';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(msg: MailMessage): Promise<void>;
}

export function createMailer(config: AppConfig, log: Logger): Mailer {
  const { smtp } = config;
  if (!smtp.host) {
    if (config.isProd) log.error('SMTP is not configured: password-reset emails cannot be delivered. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASSWORD.');
    else log.warn('SMTP is not configured: reset links will be printed to this console (development only).');
    return {
      async send(msg) {
        if (config.isProd) throw new Error('SMTP is not configured');
        log.info({ to: msg.to, subject: msg.subject }, `DEV MAIL\n${msg.text}`);
      }
    };
  }
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: smtp.user ? { user: smtp.user, pass: smtp.password ?? '' } : undefined
  });
  return {
    async send(msg) {
      await transport.sendMail({ from: smtp.from, ...msg });
    }
  };
}

export function resetEmail(link: string, minutes: number): Pick<MailMessage, 'subject' | 'text' | 'html'> {
  return {
    subject: 'Hồi phục mật ấn · Học Viện Bất Tử',
    text: `Có người vừa xin đặt lại mật ấn cho tài khoản của ngươi.\n\nMở liên kết sau để khắc mật ấn mới (hiệu lực ${minutes} phút, chỉ dùng được một lần):\n${link}\n\nNếu không phải ngươi, hãy bỏ qua thư này — mật ấn cũ vẫn nguyên vẹn.`,
    html: `<p>Có người vừa xin đặt lại mật ấn cho tài khoản của ngươi.</p><p><a href="${link}">Khắc mật ấn mới</a><br><small>Hiệu lực ${minutes} phút, chỉ dùng được một lần.</small></p><p>Nếu không phải ngươi, hãy bỏ qua thư này — mật ấn cũ vẫn nguyên vẹn.</p>`
  };
}
