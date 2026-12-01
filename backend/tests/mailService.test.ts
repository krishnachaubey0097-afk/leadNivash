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
});
