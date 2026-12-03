import dns from 'dns';
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.service.js';

try {
  // Cloud containers (e.g. Render) often resolve IPv6 first without outbound IPv6 routing
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore on runtimes without setDefaultResultOrder
}

export interface MailDeliveryResult {
  delivered: boolean;
  mode: 'webhook' | 'resend' | 'brevo' | 'smtp' | 'dev_preview';
}

interface MailMessagePayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

class MailService {
  private smtpConfig: { host: string; port: number; user: string; pass: string } | null = null;
  private transporter: Transporter | null = null;

  constructor() {
    const smtpUser = env.SMTP_USER?.trim();
    const rawPass = env.SMTP_PASS?.trim();
    const host = env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    // Strip accidental spaces in 16-character Gmail App Passwords (e.g. "abcd efgh ijkl mnop")
    const pass = rawPass && host.includes('gmail') ? rawPass.replace(/\s+/g, '') : rawPass;

    if (smtpUser && pass) {
      const port = Number(env.SMTP_PORT) || 587;
      this.smtpConfig = { host, port, user: smtpUser, pass };
      this.transporter = this.buildSmtpTransport(host, port, smtpUser, pass);
    }
  }

  private buildSmtpTransport(host: string, port: number, user: string, pass: string): Transporter {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 8000,
      auth: { user, pass },
    });
  }

  private sanitizeSecret(raw?: string): string {
    return (raw || '').trim().replace(/^["']+|["']+$/g, '').trim();
  }

  private getWebhookUrl(): string {
    return this.sanitizeSecret(env.MAIL_WEBHOOK_URL);
  }

  private getWebhookSecret(): string {
    return this.sanitizeSecret(env.MAIL_WEBHOOK_SECRET);
  }

  private getResendKey(): string {
    return this.sanitizeSecret(env.RESEND_API_KEY);
  }

  private getBrevoKey(): string {
    return this.sanitizeSecret(env.BREVO_API_KEY);
  }

  private hasHttpMailApi(): boolean {
    return Boolean(this.getWebhookUrl() || this.getResendKey() || this.getBrevoKey());
  }

  isSmtpConfigured(): boolean {
    return Boolean(this.hasHttpMailApi() || this.transporter);
  }

  getActiveProvider(): 'webhook' | 'resend' | 'brevo' | 'smtp' | 'none' {
    if (this.getResendKey()) return 'resend';
    if (this.getWebhookUrl()) return 'webhook';
    if (this.getBrevoKey()) return 'brevo';
    if (this.transporter) return 'smtp';
    return 'none';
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
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`Resend API error ${res.status}: ${bodyText.slice(0, 200)}`);
    }
  }

  private async sendViaBrevo(msg: MailMessagePayload): Promise<void> {
    const apiKey = this.getBrevoKey();
    if (apiKey.startsWith('xsmtpsib-')) {
      throw new Error(
        'Brevo API error 401: BREVO_API_KEY uses an SMTP key ("xsmtpsib-...") instead of a Brevo API v3 key ("xkeysib-...").'
      );
    }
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
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new Error(`Brevo API error ${res.status}: ${bodyText.slice(0, 200)}`);
    }
  }

  private async sendViaSmtpWithFallback(msg: MailMessagePayload): Promise<void> {
    if (!this.transporter || !this.smtpConfig) {
      throw new Error('SMTP transport not initialized');
    }

    const from = this.getFromAddress();
    try {
      await this.transporter.sendMail({
        from,
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      });
    } catch (primaryErr: any) {
      const errCode = String(primaryErr?.code || '').toUpperCase();
      const isNetworkIssue =
        errCode === 'ETIMEDOUT' ||
        errCode === 'ESOCKET' ||
        errCode === 'ECONNREFUSED' ||
        errCode === 'ENETUNREACH' ||
        /timeout/i.test(String(primaryErr?.message || ''));

      if (!isNetworkIssue) {
        throw primaryErr;
      }

      const fallbackPort = this.smtpConfig.port === 465 ? 587 : 465;
      logger.warn(
        `Primary SMTP port ${this.smtpConfig.port} timed out (${errCode || 'TIMEOUT'}); retrying port ${fallbackPort}.`
      );
      const fallbackTransport = this.buildSmtpTransport(
        this.smtpConfig.host,
        fallbackPort,
        this.smtpConfig.user,
        this.smtpConfig.pass
      );
      await fallbackTransport.sendMail({
        from,
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      });
    }
  }

  private formatSafeDeliveryError(err: any): string {
    const raw = String(err?.message || '');
    const code = String(err?.code || '').toUpperCase();

    if (
      code === 'ETIMEDOUT' ||
      code === 'ECONNREFUSED' ||
      code === 'ENETUNREACH' ||
      code === 'ESOCKET' ||
      /timeout/i.test(raw)
    ) {
      logger.error(
        'SMTP ports 465/587 timed out on this host. Configure BREVO_API_KEY or RESEND_API_KEY in Render Environment for HTTPS port-443 email delivery.'
      );
      return 'Verification email could not be delivered right now. Please sign in using Continue with Google or Password.';
    }

    if (code === 'EAUTH' || /invalid login|username and password not accepted|535/i.test(raw)) {
      logger.error('Mail server rejected credentials (EAUTH). Check App Password or API key.');
      return 'Verification email service is temporarily unavailable. Please sign in using Continue with Google or Password.';
    }

    if (/Resend API error|Brevo API error/i.test(raw)) {
      logger.error(`HTTPS mail API rejected request: ${raw}`);
      return 'Verification email service is temporarily unavailable. Please sign in using Continue with Google or Password.';
    }

    return 'Could not send verification email right now. Please try again or sign in with Google or Password.';
  }

  private async sendViaWebhook(msg: MailMessagePayload): Promise<void> {
    const url = this.getWebhookUrl();
    const secret = this.getWebhookSecret();

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      throw new Error('Mail webhook URL is invalid. Paste the deployed Google Apps Script /exec URL.');
    }

    if (parsedUrl.pathname.endsWith('/edit')) {
      throw new Error(
        'Mail webhook URL points to Apps Script /edit page instead of the deployed Web App /exec URL.'
      );
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret: secret || undefined,
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (res.url && res.url.includes('accounts.google.com')) {
      throw new Error(
        'Mail webhook redirected to Google Sign-In. In Apps Script Deploy settings, set "Who has access" to "Anyone".'
      );
    }

    const bodyText = await res.text().catch(() => '');

    if (!res.ok) {
      throw new Error(`Mail webhook error ${res.status}: ${bodyText.slice(0, 200)}`);
    }

    const trimmed = bodyText.trim();
    if (trimmed.startsWith('<')) {
      throw new Error(
        'Mail webhook returned HTML instead of JSON. Ensure Apps Script is deployed as Web App (Anyone) using the /exec URL.'
      );
    }

    let payload: any = null;
    if (trimmed) {
      try {
        payload = JSON.parse(trimmed);
      } catch {
        payload = null;
      }
    }

    if (payload && payload.ok === false) {
      throw new Error(`Mail webhook rejected: ${payload.error || 'unknown error'}`);
    }
  }

  /**
   * Dispatches transactional email with automatic failover across configured providers:
   * 1) Resend HTTPS API, 2) Google Apps Script HTTPS Webhook, 3) Brevo HTTPS API, 4) Nodemailer SMTP.
   */
  private async dispatchEmail(msg: MailMessagePayload): Promise<MailDeliveryResult> {
    if (env.NODE_ENV === 'test') {
      return { delivered: false, mode: 'dev_preview' };
    }

    const attempts: Array<{
      mode: Exclude<MailDeliveryResult['mode'], 'dev_preview'>;
      enabled: boolean;
      send: () => Promise<void>;
    }> = [
      { mode: 'resend', enabled: Boolean(this.getResendKey()), send: () => this.sendViaResend(msg) },
      { mode: 'webhook', enabled: Boolean(this.getWebhookUrl()), send: () => this.sendViaWebhook(msg) },
      { mode: 'brevo', enabled: Boolean(this.getBrevoKey()), send: () => this.sendViaBrevo(msg) },
      { mode: 'smtp', enabled: Boolean(this.transporter), send: () => this.sendViaSmtpWithFallback(msg) },
    ];

    const enabledAttempts = attempts.filter((a) => a.enabled);
    if (enabledAttempts.length === 0) {
      return { delivered: false, mode: 'dev_preview' };
    }

    let lastErr: any = null;
    for (let i = 0; i < enabledAttempts.length; i++) {
      const candidate = enabledAttempts[i]!;
      try {
        await candidate.send();
        return { delivered: true, mode: candidate.mode };
      } catch (err: any) {
        lastErr = err;
        const hasFallback = i < enabledAttempts.length - 1;
        if (hasFallback) {
          logger.warn(
            `Mail provider "${candidate.mode}" failed (${err?.message || 'error'}); falling back to next configured provider.`
          );
        }
      }
    }

    throw lastErr;
  }

  async sendPasswordResetEmail(to: string, resetToken: string, otp?: string): Promise<void> {
    const baseUrl =
      env.CLIENT_URL && !env.CLIENT_URL.includes('localhost')
        ? env.CLIENT_URL
        : env.NODE_ENV === 'production'
        ? 'https://leadnivash.com'
        : env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${baseUrl.replace(/\/+$/, '')}/reset-password?token=${resetToken}`;
    const subject = otp
      ? `Your leadNivash Password Reset Code: ${otp}`
      : 'leadNivash Password Reset Request';
    const text = otp
      ? `Your leadNivash password reset OTP code is ${otp} (expires in 10 minutes).\n\nAlternatively, click this link to set a new password (expires in 30 minutes):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`
      : `You requested a password reset for your leadNivash account.\n\nClick the link below to set a new password:\n${resetUrl}\n\nThis link will expire in 30 minutes. If you did not request this, please ignore this email.`;
    const otpBlock = otp
      ? `
        <div style="margin: 20px 0; padding: 18px; background: #F7F9F8; border: 1px solid #D5E2DA; border-radius: 12px; text-align: center;">
          <p style="margin: 0 0 6px; font-size: 11px; font-weight: 700; color: #018E45; text-transform: uppercase; letter-spacing: 0.08em;">6-Digit Reset OTP (Valid 10 Minutes)</p>
          <span style="font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #018E45; font-family: monospace;">${otp}</span>
        </div>
      `
      : '';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
        <h2 style="color: #12140F; margin-top: 0;">Reset Your leadNivash Password</h2>
        <p style="color: #475569; font-size: 15px; line-height: 1.5;">
          ${otp ? 'Enter the 6-digit OTP verification code below to reset your password, or use the direct reset link:' : 'We received a request to reset the password for your leadNivash broker workspace.'}
        </p>
        ${otpBlock}
        <div style="margin: 20px 0;">
          <a href="${resetUrl}" style="background-color: #018E45; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">
            Reset Password via Link
          </a>
        </div>
        <p style="color: #64748b; font-size: 13px;">
          OTP code expires in 10 minutes; reset link expires in 30 minutes. If you did not request a password reset, you can safely ignore this email.
        </p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 12px;">leadNivash · Real Estate Broker Operating System</p>
      </div>
    `;

    try {
      const result = await this.dispatchEmail({ to, subject, text, html });
      if (result.delivered) {
        logger.info(`Password reset email sent via ${result.mode}`);
      } else {
        logger.info(`[MailService:Dev] Password reset requested. OTP: ${otp || 'n/a'} | Reset URL: ${resetUrl}`);
      }
    } catch (err: any) {
      logger.error(`Failed to send password reset email (${err?.code || 'ERR'}): ${err.message}`);
      if (env.NODE_ENV === 'production') {
        const mailErr: any = new Error(this.formatSafeDeliveryError(err));
        mailErr.statusCode = 503;
        mailErr.code = 'MAIL_DELIVERY_FAILED';
        mailErr.exposeSafeMessage = true;
        throw mailErr;
      }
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
        logger.error(`Failed to send verification OTP email (${err?.code || 'ERR'}): ${err.message}`);
        if (env.NODE_ENV === 'production') {
          const mailErr: any = new Error(this.formatSafeDeliveryError(err));
          mailErr.statusCode = 503;
          mailErr.code = 'MAIL_DELIVERY_FAILED';
          mailErr.exposeSafeMessage = true;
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
      cfgErr.exposeSafeMessage = true;
      throw cfgErr;
    }

    logger.info(`[MailService:Dev] Verification OTP (${purpose}) for ${to}: ${otp}`);
    return { delivered: false, mode: 'dev_preview' };
  }
}

export const mailService = new MailService();
