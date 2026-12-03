import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mailService } from '../src/services/mail.service.js';
import { env } from '../src/config/env.js';

describe('MailService Webhook & Provider Failover', () => {
  const originalEnv = { ...env };

  beforeEach(() => {
    vi.restoreAllMocks();
    (env as any).NODE_ENV = 'production';
    (env as any).MAIL_WEBHOOK_URL = '';
    (env as any).MAIL_WEBHOOK_SECRET = '';
    (env as any).RESEND_API_KEY = '';
    (env as any).BREVO_API_KEY = '';
  });

  afterEach(() => {
    Object.assign(env, originalEnv);
  });

  it('rejects /edit Apps Script URL or HTML Sign-In responses cleanly instead of silent false-success', async () => {
    (env as any).MAIL_WEBHOOK_URL = 'https://script.google.com/d/abc123/edit';

    await expect(
      mailService.sendVerificationOtp('broker@example.com', '123456', 'login')
    ).rejects.toThrow();

    (env as any).MAIL_WEBHOOK_URL = 'https://script.google.com/macros/s/abc123/exec';
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      url: 'https://accounts.google.com/v3/signin/identifier',
      text: async () => '<html><body>Sign in</body></html>',
    } as any);

    await expect(
      mailService.sendVerificationOtp('broker@example.com', '123456', 'login')
    ).rejects.toThrow();
  });

  it('automatically falls back to Brevo if Mail Webhook fails when both are configured', async () => {
    (env as any).MAIL_WEBHOOK_URL = 'https://script.google.com/macros/s/abc123/exec';
    (env as any).BREVO_API_KEY = 'xkeysib-test-fallback-key';

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        url: 'https://script.google.com/macros/s/abc123/exec',
        text: async () => JSON.stringify({ ok: false, error: 'Unauthorized' }),
      } as any)
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ messageId: 'msg-123' }),
      } as any);

    const res = await mailService.sendVerificationOtp('broker@example.com', '654321', 'login');
    expect(res.delivered).toBe(true);
    expect(res.mode).toBe('brevo');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('sends branded Resend OTP, Welcome, and Subscription Receipt emails with reply_to contact@leadnivash.com', async () => {
    (env as any).RESEND_API_KEY = 're_test_key_123';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ id: 'resend_email_1' }),
    } as any);

    const otpRes = await mailService.sendVerificationOtp('newbroker@leadnivash.com', '849201', 'login');
    expect(otpRes.delivered).toBe(true);
    expect(otpRes.mode).toBe('resend');

    await mailService.sendWelcomeEmail('newbroker@leadnivash.com', 'Vikram');
    await mailService.sendSubscriptionReceiptEmail({
      to: 'newbroker@leadnivash.com',
      name: 'Vikram',
      planName: 'Yearly Plan',
      amountINR: 3299,
      referenceId: 'pay_test_999',
      expiresAt: new Date('2027-12-03T00:00:00Z'),
    });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    const firstCallInit = fetchSpy.mock.calls[0]![1] as any;
    const firstBody = JSON.parse(firstCallInit.body);
    expect(firstBody.reply_to).toBe('contact@leadnivash.com');
    expect(firstBody.html).toContain('leadnivash.com');
    expect(firstBody.html).toContain('849201');

    const receiptBody = JSON.parse((fetchSpy.mock.calls[2]![1] as any).body);
    expect(receiptBody.subject).toContain('3299');
    expect(receiptBody.html).toContain('pay_test_999');
  });
});
