import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { VerificationMailer } from './verification-outbox-worker';

export class SmtpVerificationMailer implements VerificationMailer {
  private readonly transport: Transporter;
  constructor(smtpUrl: string, private readonly from: string) {
    const parsed = new URL(smtpUrl);
    if (!['smtp:', 'smtps:'].includes(parsed.protocol) || !parsed.hostname || parsed.search || parsed.hash ||
        (parsed.pathname !== '' && parsed.pathname !== '/') || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from)) {
      throw new Error('Invalid SMTP configuration');
    }
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    this.transport = nodemailer.createTransport({
      url: smtpUrl,
      requireTLS: !local && parsed.protocol === 'smtp:',
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 30000,
    });
  }

  async sendVerification(email: string, verificationUrl: string): Promise<void> {
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) throw new Error('Invalid recipient');
    const url = new URL(verificationUrl);
    if (url.username || url.password || (url.protocol !== 'https:' &&
        !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))) throw new Error('Invalid verification URL');
    const result = await this.transport.sendMail({
      from: this.from, to: email, subject: 'Confirme seu e-mail na KnowBack',
      text: `Confirme seu endereço de e-mail acessando o link abaixo:\n\n${url.href}\n\nSe você não solicitou este cadastro, ignore esta mensagem.`,
    });
    if (!result.accepted?.length) throw new Error('Email not accepted');
  }

  close(): void { this.transport.close(); }
}
