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

  private escapeHtml(raw: string): string {
    return String(raw || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private renderOtpBox(otp: string, label: string, expiryText: string): string {
    const safeOtp = this.escapeHtml(otp);
    const safeLabel = this.escapeHtml(label);
    const safeExpiry = this.escapeHtml(expiryText);
    return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;background-color:#F4FAF6;border:1px solid #CFE3D5;border-radius:14px;">
        <tr>
          <td align="center" style="padding:20px 16px 8px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;line-height:1.4;letter-spacing:0.08em;text-transform:uppercase;color:#018E45;">
            ${safeLabel}
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:4px 16px 10px 16px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;background-color:#FFFFFF;border:1.5px solid #A7DEC0;border-radius:10px;">
              <tr>
                <td align="center" style="padding:14px 22px 14px 30px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,Courier,monospace;font-size:32px;line-height:1.2;font-weight:800;letter-spacing:8px;color:#12140F;white-space:nowrap;">
                  <span style="display:inline-block;color:#12140F;text-decoration:none;">${safeOtp}</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:2px 16px 18px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#475569;">
            ${safeExpiry}
          </td>
        </tr>
      </table>
    `.trim();
  }

  private renderBrandedEmail(opts: {
    badge: string;
    title: string;
    subtitle: string;
    bodyHtml: string;
    preheader?: string;
    footerNote?: string;
  }): string {
    const safeBadge = this.escapeHtml(opts.badge);
    const safeTitle = this.escapeHtml(opts.title);
    const safeSubtitle = this.escapeHtml(opts.subtitle);
    const safePreheader = this.escapeHtml(opts.preheader || opts.subtitle);
    const footerNoteHtml = opts.footerNote
      ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin-top:20px;border-collapse:collapse;background-color:#F8FAF7;border-left:3px solid #018E45;border-radius:6px;">
          <tr>
            <td style="padding:12px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#475569;">
              ${this.escapeHtml(opts.footerNote)}
            </td>
          </tr>
        </table>
      `.trim()
      : '';

    return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${safeTitle}</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    a[x-apple-data-detectors], #MessageViewBody a, u + #body a {
      color: inherit !important;
      text-decoration: none !important;
      font-size: inherit !important;
      font-family: inherit !important;
      font-weight: inherit !important;
      line-height: inherit !important;
    }
  </style>
</head>
<body id="body" style="margin:0;padding:0;background-color:#F5F7F4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#12140F;">
  <div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#F5F7F4;opacity:0;">
    ${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F7F4" style="width:100%;background-color:#F5F7F4;border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:28px 14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8DF;border-radius:16px;border-collapse:separate;overflow:hidden;">
          <tr>
            <td style="height:4px;background-color:#018E45;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="background-color:#12140F;padding:18px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td valign="middle" align="left">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                      <tr>
                        <td valign="middle" style="padding-right:10px;">
                          <img src="https://leadnivash.com/logo-icon.png" width="28" height="28" alt="LeadNivash" style="display:block;width:28px;height:28px;border-radius:7px;background-color:#FFFFFF;" />
                        </td>
                        <td valign="middle" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:18px;font-weight:800;line-height:1.2;letter-spacing:-0.02em;color:#FFFFFF;">
                          Lead<span style="color:#D7F79A;">Nivash</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td valign="middle" align="right" style="padding-left:12px;">
                    <span style="display:inline-block;padding:5px 11px;border-radius:999px;background-color:#D7F79A;color:#12140F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:10px;font-weight:800;line-height:1.2;text-transform:uppercase;letter-spacing:0.06em;white-space:nowrap;">
                      ${safeBadge}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 24px 24px;background-color:#FFFFFF;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
                <tr>
                  <td style="padding:0 0 8px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:21px;line-height:1.3;font-weight:800;color:#12140F;">
                    ${safeTitle}
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 0 22px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#475569;">
                    ${safeSubtitle}
                  </td>
                </tr>
                <tr>
                  <td style="padding:0;">
                    ${opts.bodyHtml}
                  </td>
                </tr>
                ${footerNoteHtml ? `<tr><td style="padding:0;">${footerNoteHtml}</td></tr>` : ''}
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAF7;padding:16px 24px;border-top:1px solid #E2E8DF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.6;color:#64748B;">
              <strong>LeadNivash</strong> &middot; Real Estate Broker Operating System<br />
              Website: <a href="https://leadnivash.com" style="color:#018E45;text-decoration:none;font-weight:600;">leadnivash.com</a> &nbsp;&middot;&nbsp; Support: <a href="mailto:contact@leadnivash.com" style="color:#018E45;text-decoration:none;font-weight:600;">contact@leadnivash.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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
      ? `Your LeadNivash Password Reset Code: ${otp}`
      : 'LeadNivash Password Reset Request';
    const text = otp
      ? `Your LeadNivash password reset OTP code is ${otp} (expires in 10 minutes).\n\nAlternatively, use this link to set a new password (expires in 30 minutes):\n${resetUrl}\n\nIf you did not request this, please ignore this email.`
      : `You requested a password reset for your LeadNivash account.\n\nClick the link below to set a new password:\n${resetUrl}\n\nThis link will expire in 30 minutes. If you did not request this, please ignore this email.`;
    const otpBlock = otp
      ? this.renderOtpBox(otp, '6-Digit Reset OTP', 'Expires in 10 minutes · Single-use code')
      : '';
    const html = this.renderBrandedEmail({
      badge: 'Security Reset',
      title: 'Reset Your Workspace Password',
      subtitle: otp
        ? 'Enter the 6-digit verification code below to reset your password, or use the direct reset button.'
        : 'We received a request to reset the password for your LeadNivash broker workspace.',
      preheader: otp
        ? `Your LeadNivash password reset OTP is ${otp}. Valid for 10 minutes.`
        : 'Reset your LeadNivash broker workspace password.',
      bodyHtml: `
        ${otpBlock}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr>
            <td align="left" style="padding-top:${otp ? '20px' : '0px'};">
              <a href="${this.escapeHtml(resetUrl)}" style="display:inline-block;background-color:#12140F;color:#FFFFFF;padding:12px 22px;text-decoration:none;border-radius:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-weight:700;font-size:13px;line-height:1.2;">
                Reset Password via Link &rarr;
              </a>
            </td>
          </tr>
        </table>
      `,
      footerNote:
        'OTP codes expire in 10 minutes and reset links expire in 30 minutes. Never share verification codes or passwords with anyone.',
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
        : purpose === 'verify_email'
        ? 'verify your email address on LeadNivash'
        : 'sign in to your LeadNivash broker workspace';
    const subject = `Your LeadNivash Verification Code: ${otp}`;
    const text = `Your LeadNivash verification code is ${otp}.\n\nEnter this 6-digit code to ${actionLabel}. It expires in 10 minutes.\n\nIf you did not request this code, you can safely ignore this email.`;
    const html = this.renderBrandedEmail({
      badge: 'Verification OTP',
      title: 'Verify Your Email Address',
      subtitle: `Enter the 6-digit verification code below to ${actionLabel}.`,
      preheader: `Your LeadNivash verification code is ${otp}. Valid for 10 minutes.`,
      bodyHtml: this.renderOtpBox(
        otp,
        'One-Time Verification Code',
        'Expires in 10 minutes · Single-use security code'
      ),
      footerNote:
        'If you did not request this code, you can safely ignore this email. Never share your OTP with anyone—LeadNivash support will never ask for it.',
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
    const firstName = (name || 'Broker').trim().split(/\s+/)[0] || 'Broker';
    const subject = 'Welcome to LeadNivash — Your 14-Day Free Trial Is Active';
    const text = `Hi ${firstName},\n\nWelcome to LeadNivash! Your broker workspace and 14-day free trial are now active at https://leadnivash.com/app.\n\nReply to contact@leadnivash.com anytime if you need help setting up listings or flyers.`;
    const html = this.renderBrandedEmail({
      badge: 'Welcome',
      title: `Welcome aboard, ${firstName}!`,
      subtitle: 'Your private real estate broker workspace and 14-day free trial are now active.',
      preheader: 'Your 14-day LeadNivash free trial is active. Open your broker workspace.',
      bodyHtml: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;background-color:#F7F9F8;border:1px solid #D5E2DA;border-radius:12px;">
          <tr>
            <td style="padding:16px 18px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.7;color:#334155;">
              <strong style="color:#12140F;display:block;margin-bottom:6px;">Quick Next Steps:</strong>
              &bull; Paste any WhatsApp listing into <strong>Quick Chat</strong> for instant AI parsing<br />
              &bull; Keep private seller/owner phone numbers isolated in your encrypted vault<br />
              &bull; Share branded property flyers &amp; export Excel/PDF reports cleanly
            </td>
          </tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr>
            <td align="left" style="padding-top:20px;">
              <a href="https://leadnivash.com/app" style="display:inline-block;background-color:#12140F;color:#FFFFFF;padding:12px 22px;text-decoration:none;border-radius:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-weight:700;font-size:13px;line-height:1.2;">
                Open Broker Workspace &rarr;
              </a>
            </td>
          </tr>
        </table>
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
    const safePlan = this.escapeHtml(opts.planName);
    const safeRef = this.escapeHtml(opts.referenceId);
    const subject = `LeadNivash Plan Activated — ${opts.planName} (₹${opts.amountINR})`;
    const text = `Hi ${opts.name},\n\nYour ${opts.planName} subscription (₹${opts.amountINR}) is active through ${formattedExpiry}. Reference: ${opts.referenceId}.\n\nManage billing anytime at https://leadnivash.com/app/settings.`;
    const html = this.renderBrandedEmail({
      badge: 'Payment Confirmed',
      title: 'Your Subscription Is Active',
      subtitle: `Thank you, ${opts.name}. Your ${opts.planName} has been activated on your broker workspace.`,
      preheader: `${opts.planName} activated through ${formattedExpiry} (Ref: ${opts.referenceId}).`,
      bodyHtml: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid #D5E2DA;border-radius:12px;background-color:#F7F9F8;border-collapse:separate;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;">
          <tr><td style="padding:11px 16px;color:#64748B;">Plan</td><td align="right" style="padding:11px 16px;font-weight:700;color:#12140F;">${safePlan}</td></tr>
          <tr><td style="padding:11px 16px;border-top:1px solid #E2E8DF;color:#64748B;">Amount Paid</td><td align="right" style="padding:11px 16px;border-top:1px solid #E2E8DF;font-weight:700;color:#018E45;">&#8377;${opts.amountINR}</td></tr>
          <tr><td style="padding:11px 16px;border-top:1px solid #E2E8DF;color:#64748B;">Active Through</td><td align="right" style="padding:11px 16px;border-top:1px solid #E2E8DF;font-weight:700;color:#12140F;">${formattedExpiry}</td></tr>
          <tr><td style="padding:11px 16px;border-top:1px solid #E2E8DF;color:#64748B;">Reference ID</td><td align="right" style="padding:11px 16px;border-top:1px solid #E2E8DF;font-family:'SFMono-Regular',Consolas,monospace;color:#334155;">${safeRef}</td></tr>
        </table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr>
            <td align="left" style="padding-top:20px;">
              <a href="https://leadnivash.com/app/settings" style="display:inline-block;background-color:#12140F;color:#FFFFFF;padding:12px 22px;text-decoration:none;border-radius:10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-weight:700;font-size:13px;line-height:1.2;">
                View Billing Settings &rarr;
              </a>
            </td>
          </tr>
        </table>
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
