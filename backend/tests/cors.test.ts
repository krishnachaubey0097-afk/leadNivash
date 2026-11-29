import { describe, it, expect } from 'vitest';
import { isAllowedOrigin, getSafeReturnOrigin } from '../src/config/cors.js';

describe('Strict CORS & Return-Origin Validation', () => {
  it('permits legitimate LeadNivash, Vercel, and Render HTTPS origins', () => {
    expect(isAllowedOrigin('https://lead-nivash.vercel.app')).toBe(true);
    expect(isAllowedOrigin('https://lead-nivash-frontend.vercel.app')).toBe(true);
    expect(isAllowedOrigin('https://leadnivash.onrender.com')).toBe(true);
    expect(isAllowedOrigin('https://leadnivash.in')).toBe(true);
    expect(isAllowedOrigin('https://www.leadnivash.com')).toBe(true);
  });

  it('rejects lookalike attacker domains using substring spoofing', () => {
    expect(isAllowedOrigin('https://evil-leadnivash.com')).toBe(false);
    expect(isAllowedOrigin('https://leadnivash.attacker.io')).toBe(false);
    expect(isAllowedOrigin('https://lead-nivash.vercel.app.evil.com')).toBe(false);
    expect(isAllowedOrigin('https://notleadnivesh.xyz')).toBe(false);
    expect(isAllowedOrigin('javascript:alert(1)')).toBe(false);
  });

  it('returns safe fallback origin when an untrusted returnOrigin is supplied', () => {
    const safe = getSafeReturnOrigin('https://evil-leadnivash.com');
    expect(safe).not.toContain('evil-leadnivash');
  });
});
