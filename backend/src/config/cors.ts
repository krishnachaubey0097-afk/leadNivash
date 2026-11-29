import { env } from './env.js';

const LOCAL_HOST_ORIGIN_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/i;
const VERCEL_ORIGIN_RE = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app$/i;
const RENDER_ORIGIN_RE = /^https:\/\/[a-z0-9-]+\.onrender\.com$/i;
const LEADNIVASH_DOMAIN_RE = /^https:\/\/(?:[a-z0-9-]+\.)?leadnivas[h]?\.(?:in|com|app|co\.in)$/i;

/**
 * Parses explicit allowed origins from environment configuration (`CORS_ORIGINS` & `CLIENT_URL`).
 */
export function getConfiguredOrigins(): Set<string> {
  const configured = new Set<string>();
  const rawList = env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
  for (const item of rawList) {
    configured.add(item.replace(/\/+$/, ''));
  }
  if (env.CLIENT_URL) {
    try {
      const parsed = new URL(env.CLIENT_URL);
      configured.add(`${parsed.protocol}//${parsed.host}`);
    } catch {
      // Ignore malformed CLIENT_URL when building allowlist
    }
  }
  return configured;
}

/**
 * Validates whether an HTTP Origin is permitted for CORS and post-checkout redirects.
 * Uses anchored domain/subdomain patterns (never `.includes()` substring checks).
 */
export function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  const normalized = origin.trim().replace(/\/+$/, '');
  const configured = getConfiguredOrigins();

  if (configured.has('*') || configured.has(normalized)) {
    return true;
  }

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return false;
  }

  const canonicalOrigin = `${parsed.protocol}//${parsed.host}`;

  if (
    VERCEL_ORIGIN_RE.test(canonicalOrigin) ||
    RENDER_ORIGIN_RE.test(canonicalOrigin) ||
    LEADNIVASH_DOMAIN_RE.test(canonicalOrigin)
  ) {
    return true;
  }

  if (env.NODE_ENV !== 'production' && LOCAL_HOST_ORIGIN_RE.test(canonicalOrigin)) {
    return true;
  }

  return false;
}

/**
 * Resolves a validated return origin for payment gateway redirects.
 */
export function getSafeReturnOrigin(requestedOrigin?: string): string {
  if (requestedOrigin && isAllowedOrigin(requestedOrigin)) {
    try {
      const u = new URL(requestedOrigin);
      return `${u.protocol}//${u.host}`;
    } catch {
      // Fall through to configured fallback
    }
  }

  const fallback =
    env.CLIENT_URL && !LOCAL_HOST_ORIGIN_RE.test(env.CLIENT_URL)
      ? env.CLIENT_URL
      : env.NODE_ENV === 'production'
      ? 'https://lead-nivash-frontend.vercel.app'
      : env.CLIENT_URL || 'http://localhost:5173';

  return fallback.replace(/\/+$/, '');
}
