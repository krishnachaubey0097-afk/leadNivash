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
      (env.SMTP_USER?.trim() ? `leadNivash <${env.SMTP_USER.trim()}>` : 'leadNivash <contact@leadnivash.com>')
    );
  }

  private getReplyToAddress(): string {
    return 'contact@leadnivash.com';
  }

  private renderBrandedEmail(opts: {
    badge: string;
    title: string;
    subtitle: string;
    bodyHtml: string;
    footerNote?: string;
  }): string {
    const { badge, title, subtitle, bodyHtml, footerNote } = opts;
    return `
      <!doctype html>
      <html lang="en">
      <body style="margin:0;padding:24px 12px;background-color:#F5F7F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#12140F;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #E2E8DF;overflow:hidden;">
          <tr>
            <td style="background:#12140F;padding:20px 26px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:19px;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">
                    lead<span style="color:#D7F79A;">Nivash</span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#D7F79A;color:#12140F;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;">
                      ${badge}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 26px 22px;">
              <h1 style="margin:0 0 8px;font-size:21px;line-height:1.3;font-weight:800;color:#12140F;">
                ${title}
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                ${subtitle}
              </p>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#F8FAF7;padding:16px 26px;border-top:1px solid #E2E8DF;font-size:11px;line-height:1.6;color:#64748B;">
              ${footerNote ? `<p style="margin:0 0 8px;color:#475569;">${footerNote}</p>` : ''}
              <p style="margin:0;">
                <strong>leadNivash</strong> · Real Estate Broker Operating System<br />
                Website: <a href="https://leadnivash.com" style="color:#018E45;text-decoration:none;font-weight:600;">leadnivash.com</a> · Support: <a href="mailto:contact@leadnivash.com" style="color:#018E45;text-decoration:none;font-weight:600;">contact@leadnivash.com</a>
              </p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `.trim();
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
        reply_to: this.getReplyToAddress(),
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
        replyTo: { email: this.getReplyToAddress(), name: 'leadNivash Support' },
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
    const replyTo = this.getReplyToAddress();
    try {
      await this.transporter.sendMail({
        from,
        replyTo,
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
        replyTo,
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
        <div style="margin:0 0 20px;padding:18px;background:#F7F9F8;border:1px solid #D5E2DA;border-radius:12px;text-align:center;">
          <p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#018E45;text-transform:uppercase;letter-spacing:0.08em;">
            6-Digit Reset OTP (Valid 10 Minutes)
          </p>
          <span style="font-size:32px;font-weight:900;letter-spacing:8px;color:#018E45;font-family:monospace;">${otp}</span>
        </div>
      `
      : '';
    const html = this.renderBrandedEmail({
      badge: 'Security Reset',
      title: 'Reset Your Workspace Password',
      subtitle: otp
        ? 'Enter the 6-digit OTP verification code below to reset your password, or use the direct reset button:'
        : 'We received a request to reset the password for your leadNivash broker workspace.',
      bodyHtml: `
        ${otpBlock}
        <div style="margin:18px 0 8px;">
          <a href="${resetUrl}" style="display:inline-block;background-color:#12140F;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;">
            Reset Password via Link &rarr;
          </a>
        </div>
      `,
      footerNote:
        'OTP code expires in 10 minutes and the reset link expires in 30 minutes. Never share OTP codes or passwords with anyone.',
    });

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
    const subject = `Your leadNivash Verification Code: ${otp}`;
    const text = `Your leadNivash verification code is ${otp}. Enter this code to ${actionLabel}. It expires in 10 minutes.`;
    const html = this.renderBrandedEmail({
      badge: 'Verification OTP',
      title: 'Verify Your Email Address',
      subtitle: `Use the 6-digit verification code below to ${actionLabel}:`,
      bodyHtml: `
        <div style="margin:0 0 18px;padding:18px;background:#F7F9F8;border:1px solid #D5E2DA;border-radius:12px;text-align:center;">
          <span style="font-size:32px;font-weight:900;letter-spacing:8px;color:#018E45;font-family:monospace;">${otp}</span>
        </div>
        <p style="margin:0;font-size:12px;color:#475569;line-height:1.5;">
          This code expires in <strong>10 minutes</strong>. If you did not initiate this request, you can safely ignore this email.
        </p>
      `,
      footerNote: 'Never share your 6-digit OTP code with anyone. leadNivash support will never ask for your OTP.',
    });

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

  async sendWelcomeEmail(to: string, name: string): Promise<void> {
    if (!this.isSmtpConfigured() || env.NODE_ENV === 'test') return;
    const firstName = (name || 'Broker').trim().split(/\s+/)[0];
    const subject = 'Welcome to leadNivash — Your 14-Day Free Trial Is Active';
    const text = `Hi ${firstName},\n\nWelcome to leadNivash! Your broker workspace and 14-day free trial are now active at https://leadnivash.com/app.\n\nReply to contact@leadnivash.com anytime if you need help setting up listings or flyers.`;
    const html = this.renderBrandedEmail({
      badge: 'Welcome',
      title: `Welcome aboard, ${firstName}!`,
      subtitle: 'Your private real estate broker workspace and 14-day free trial are active.',
      bodyHtml: `
        <div style="padding:14px 16px;background:#F7F9F8;border:1px solid #D5E2DA;border-radius:12px;font-size:13px;color:#334155;line-height:1.6;margin:0 0 18px;">
          <strong style="color:#12140F;display:block;margin-bottom:6px;">Quick Next Steps:</strong>
          &bull; Paste any WhatsApp listing into <strong>Quick Chat</strong> for instant AI parsing<br />
          &bull; Keep private seller/owner phone numbers isolated in your encrypted vault<br />
          &bull; Share branded property flyers &amp; export Excel/PDF reports cleanly
        </div>
        <a href="https://leadnivash.com/app" style="display:inline-block;background-color:#12140F;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;">
          Open Broker Workspace &rarr;
        </a>
      `,
      footerNote: 'Need onboarding support? Simply reply to this email or write to contact@leadnivash.com.',
    });
    try {
      await this.dispatchEmail({ to, subject, text, html });
    } catch (err: any) {
      logger.warn(`Non-blocking welcome email skipped: ${err?.message || 'unknown'}`);
    }
  }

  async sendSubscriptionReceiptEmail(opts: {
    to: string;
    name: string;
    planName: string;
    amountINR: number;
    referenceId: string;
    expiresAt: Date;
  }): Promise<void> {
    if (!this.isSmtpConfigured() || env.NODE_ENV === 'test') return;
    const formattedExpiry = opts.expiresAt.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const subject = `leadNivash Plan Activated — ${opts.planName} (₹${opts.amountINR})`;
    const text = `Hi ${opts.name},\n\nYour ${opts.planName} subscription (₹${opts.amountINR}) is active through ${formattedExpiry}. Reference: ${opts.referenceId}.\n\nManage billing anytime at https://leadnivash.com/app/settings.`;
    const html = this.renderBrandedEmail({
      badge: 'Payment Confirmed',
      title: 'Your Subscription Is Active',
      subtitle: `Thank you, ${opts.name}. Your ${opts.planName} has been activated on your broker workspace.`,
      bodyHtml: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #D5E2DA;border-radius:12px;background:#F7F9F8;font-size:13px;margin:0 0 18px;">
          <tr><td style="padding:10px 14px;color:#64748B;">Plan</td><td align="right" style="padding:10px 14px;font-weight:700;color:#12140F;">${opts.planName}</td></tr>
          <tr><td style="padding:10px 14px;border-top:1px solid #E2E8DF;color:#64748B;">Amount Paid</td><td align="right" style="padding:10px 14px;border-top:1px solid #E2E8DF;font-weight:700;color:#018E45;">&#8377;${opts.amountINR}</td></tr>
          <tr><td style="padding:10px 14px;border-top:1px solid #E2E8DF;color:#64748B;">Active Through</td><td align="right" style="padding:10px 14px;border-top:1px solid #E2E8DF;font-weight:700;color:#12140F;">${formattedExpiry}</td></tr>
          <tr><td style="padding:10px 14px;border-top:1px solid #E2E8DF;color:#64748B;">Reference ID</td><td align="right" style="padding:10px 14px;border-top:1px solid #E2E8DF;font-family:monospace;color:#334155;">${opts.referenceId}</td></tr>
        </table>
        <a href="https://leadnivash.com/app/settings" style="display:inline-block;background-color:#12140F;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:10px;font-weight:700;font-size:13px;">
          View Billing Settings &rarr;
        </a>
      `,
      footerNote: 'Billing questions or refund requests: email contact@leadnivash.com with your Reference ID.',
    });
    try {
      await this.dispatchEmail({ to: opts.to, subject, text, html });
    } catch (err: any) {
      logger.warn(`Non-blocking payment receipt email skipped: ${err?.message || 'unknown'}`);
    }
  }
}

export const mailService = new MailService();
