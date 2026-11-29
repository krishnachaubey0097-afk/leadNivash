import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.service.js';

export interface MailDeliveryResult {
  delivered: boolean;
  mode: 'resend' | 'brevo' | 'smtp' | 'dev_preview';
}

interface MailMessagePayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

class MailService {
  private transporter: Transporter | null = null;

  constructor() {
    const smtpUser = env.SMTP_USER?.trim();
    const rawPass = env.SMTP_PASS?.trim();
    const host = env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    // Strip accidental spaces in 16-character Gmail App Passwords (e.g. "abcd efgh ijkl mnop")
    const pass = rawPass && host.includes('gmail') ? rawPass.replace(/\s+/g, '') : rawPass;

    if (smtpUser && pass) {
      const port = Number(env.SMTP_PORT) || 465;
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
          user: smtpUser,
          pass,
        },
      });
    }
  }

  private getResendKey(): string {
    return env.RESEND_API_KEY?.trim() || '';
  }

  private getBrevoKey(): string {
    return env.BREVO_API_KEY?.trim() || '';
  }

  private hasHttpMailApi(): boolean {
    return Boolean(this.getResendKey() || this.getBrevoKey());
  }

  isSmtpConfigured(): boolean {
    return Boolean(this.hasHttpMailApi() || this.transporter);
  }

  private getFromAddress(): string {
    return (
      env.EMAIL_FROM?.trim() ||
      env.SMTP_FROM?.trim() ||
      (env.SMTP_USER?.trim() ? `LeadNivash <${env.SMTP_USER.trim()}>` : 'LeadNivash <leadnivash@gmail.com>')
    );
  }

  private extractEmailAndName(rawFrom: string): { email: string; name: string } {
    const match = rawFrom.match(/^(.*?)<([^>]+)>$/);
    if (match) {
      return {
        name: (match[1] ?? '').replace(/["']/g, '').trim() || 'LeadNivash',
        email: (match[2] ?? '').trim(),
      };
    }
    return { name: 'LeadNivash', email: rawFrom.trim() || 'leadnivash@gmail.com' };
  }

  private async sendViaResend(msg: MailMessagePayload): Promise<void> {
    const apiKey = this.getResendKey();
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.getFromAddress(),
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`Resend API error ${res.status}: ${bodyText.slice(0, 200)}`);
    }
  }

  private async sendViaBrevo(msg: MailMessagePayload): Promise<void> {
    const apiKey = this.getBrevoKey();
    const sender = this.extractEmailAndName(this.getFromAddress());
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: msg.to }],
        subject: msg.subject,
        textContent: msg.text,
        htmlContent: msg.html,
      }),
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`Brevo API error ${res.status}: ${bodyText.slice(0, 200)}`);
    }
  }

  /**
   * Dispatches transactional email using configured provider priority:
   * 1) Resend HTTPS API, 2) Brevo HTTPS API, 3) Nodemailer SMTP.
   */
  private async dispatchEmail(msg: MailMessagePayload): Promise<MailDeliveryResult> {
    if (env.NODE_ENV === 'test') {
      return { delivered: false, mode: 'dev_preview' };
    }

    if (this.getResendKey()) {
      await this.sendViaResend(msg);
      return { delivered: true, mode: 'resend' };
    }

    if (this.getBrevoKey()) {
      await this.sendViaBrevo(msg);
      return { delivered: true, mode: 'brevo' };
    }

    if (this.transporter) {
      await this.transporter.sendMail({
        from: this.getFromAddress(),
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      });
      return { delivered: true, mode: 'smtp' };
    }

    return { delivered: false, mode: 'dev_preview' };
  }

  async sendPasswordResetEmail(to: string, resetToken: string): Promise<void> {
    const baseUrl =
      env.CLIENT_URL && !env.CLIENT_URL.includes('localhost')
        ? env.CLIENT_URL
        : env.NODE_ENV === 'production'
        ? 'https://lead-nivash.vercel.app'
        : env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${baseUrl.replace(/\/+$/, '')}/reset-password?token=${resetToken}`;
    const subject = 'LeadNivash Password Reset Request';
    const text = `You requested a password reset for your LeadNivash account.\n\nClick the link below to set a new password:\n${resetUrl}\n\nThis link will expire in 30 minutes. If you did not request this, please ignore this email.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <h2 style="color: #12140F; margin-top: 0;">Reset Your LeadNivash Password</h2>
        <p style="color: #475569; font-size: 15px; line-height: 1.5;">
          We received a request to reset the password for your LeadNivash broker workspace.
        </p>
        <div style="margin: 24px 0;">
          <a href="${resetUrl}" style="background-color: #018E45; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #64748b; font-size: 13px;">
          This link will expire in 30 minutes. If you did not request a password reset, you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px;">LeadNivash · Real Estate Broker Operating System</p>
      </div>
    `;

    try {
      const result = await this.dispatchEmail({ to, subject, text, html });
      if (result.delivered) {
        logger.info(`Password reset email sent via ${result.mode}`);
      } else {
        logger.info(`[MailService:Dev] Password reset requested. Reset URL: ${resetUrl}`);
      }
    } catch (err: any) {
      logger.error(`Failed to send password reset email: ${err.message}`);
    }
  }

  async sendVerificationOtp(
    to: string,
    otp: string,
    purpose: 'login' | 'register' | 'verify_email' = 'login'
  ): Promise<MailDeliveryResult> {
    const actionLabel =
      purpose === 'register'
        ? 'complete your LeadNivash registration'
        : 'sign in to your LeadNivash broker workspace';
    const subject = `Your LeadNivash Verification Code: ${otp}`;
    const text = `Your LeadNivash verification code is ${otp}. Enter this code to ${actionLabel}. It expires in 10 minutes.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <div style="display: inline-block; padding: 4px 10px; border-radius: 999px; background: #E9FAEF; color: #018E45; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;">
          LeadNivash Verification
        </div>
        <h2 style="color: #12140F; margin: 12px 0 8px; font-size: 20px;">Verify Your Email Address</h2>
        <p style="color: #475569; font-size: 14px; line-height: 1.5; margin: 0;">
          Use the 6-digit verification code below to ${actionLabel}:
        </p>
        <div style="margin: 22px 0; padding: 18px; background: #F7F9F8; border: 1px solid #D5E2DA; border-radius: 12px; text-align: center;">
          <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #018E45; font-family: monospace;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 12px; line-height: 1.5;">
          This code expires in <strong>10 minutes</strong>. Never share this OTP with anyone. If you did not request it, you can ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 11px; margin: 0;">LeadNivash · India's Real Estate Broker Operating System</p>
      </div>
    `;

    if (this.isSmtpConfigured() && env.NODE_ENV !== 'test') {
      try {
        const result = await this.dispatchEmail({ to, subject, text, html });
        logger.info(`Verification OTP email sent via ${result.mode}`);
        return result;
      } catch (err: any) {
        logger.error(`Failed to send verification OTP email: ${err.message}`);
        if (env.NODE_ENV === 'production') {
          const mailErr: any = new Error(
            'Could not send verification email right now. Please try again or sign in with Google or Password.'
          );
          mailErr.statusCode = 503;
          mailErr.code = 'MAIL_DELIVERY_FAILED';
          throw mailErr;
        }
      }
    }

    if (env.NODE_ENV === 'production') {
      logger.error('Email OTP requested in production without RESEND_API_KEY, BREVO_API_KEY, or SMTP_USER/SMTP_PASS configured.');
      const cfgErr: any = new Error(
        'Email OTP verification is temporarily unavailable. Please sign in with Google or Password.'
      );
      cfgErr.statusCode = 503;
      cfgErr.code = 'EMAIL_NOT_CONFIGURED';
      throw cfgErr;
    }

    logger.info(`[MailService:Dev] Verification OTP (${purpose}) for ${to}: ${otp}`);
    return { delivered: false, mode: 'dev_preview' };
  }
}

export const mailService = new MailService();
