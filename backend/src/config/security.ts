import type { CookieOptions, Request } from 'express';
import { env } from './env.js';

export const AUTH_COOKIES = {
  refreshTokenName: 'leadnivesh_refresh',
  loggedInMarkerName: 'leadnivesh_logged_in',
  refreshPath: '/',
  legacyRefreshPath: '/api/v1/auth',
} as const;

export const AUTH_SECURITY = {
  bcryptRounds: 12,
  refreshTokenBcryptRounds: 10,
  refreshMaxAgeMs: 30 * 24 * 60 * 60 * 1000, // 30 days
  refreshGraceWindowMs: 5 * 60 * 1000, // 5 minutes
  maxSessionsPerUser: 10,
  otpTtlMs: 10 * 60 * 1000, // 10 minutes
  otpCooldownMs: 45 * 1000, // 45 seconds
  otpMaxAttempts: 5,
} as const;

export const RATE_LIMIT_POLICY = {
  windowMs: 60 * 1000,
  globalMax: 200,
  authMax: 20,
  parseMax: 30,
  publicMax: 50,
  matchQuickMax: 100,
} as const;

function resolveCookieSecurity(req?: Request): { isSecure: boolean; sameSite: 'strict' | 'none' | 'lax' } {
  const isProd = env.NODE_ENV === 'production';
  const isSecure =
    isProd || Boolean(req?.secure || req?.headers?.['x-forwarded-proto'] === 'https');
  const sameSite: 'strict' | 'none' | 'lax' =
    env.NODE_ENV === 'test' ? 'strict' : isSecure ? 'none' : 'lax';
  return { isSecure, sameSite };
}

export function getRefreshCookieOptions(req?: Request): CookieOptions {
  const { isSecure, sameSite } = resolveCookieSecurity(req);
  return {
    httpOnly: true,
    secure: isSecure,
    sameSite,
    path: AUTH_COOKIES.refreshPath,
    maxAge: AUTH_SECURITY.refreshMaxAgeMs,
  };
}

export function getLoggedInMarkerCookieOptions(req?: Request): CookieOptions {
  const { isSecure, sameSite } = resolveCookieSecurity(req);
  return {
    httpOnly: false,
    secure: isSecure,
    sameSite,
    path: '/',
    maxAge: AUTH_SECURITY.refreshMaxAgeMs,
  };
}

export function getClearCookieOptions(req?: Request, httpOnly = true, path: string = AUTH_COOKIES.refreshPath): CookieOptions {
  const { isSecure, sameSite } = resolveCookieSecurity(req);
  return {
    httpOnly,
    secure: isSecure,
    sameSite,
    path,
  };
}
