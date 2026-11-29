import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { RATE_LIMIT_POLICY } from '../config/security.js';
import { safeCompare } from '../utils/tokenCompare.js';

/**
 * Only skips rate limiting in unit/integration tests or local non-production test harness runs.
 * NEVER trusts an unauthenticated bypass header in production unless an explicit secret matches.
 */
const isTestRequest = (req: any): boolean => {
  if (env.NODE_ENV === 'test') return true;
  if (env.NODE_ENV !== 'production' && req.headers['x-test-suite'] === 'leadnivesh-internal-test') {
    return true;
  }
  const secretKey = env.INTERNAL_TEST_BYPASS_KEY?.trim();
  const headerVal = typeof req.headers['x-test-suite'] === 'string' ? req.headers['x-test-suite'] : '';
  return Boolean(secretKey && headerVal && safeCompare(headerVal, secretKey));
};

export const globalLimiter = rateLimit({
  windowMs: RATE_LIMIT_POLICY.windowMs,
  max: RATE_LIMIT_POLICY.globalMax,
  skip: isTestRequest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please wait a minute and try again.',
    },
  },
});

export const authLimiter = rateLimit({
  windowMs: RATE_LIMIT_POLICY.windowMs,
  max: RATE_LIMIT_POLICY.authMax,
  skip: isTestRequest,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts. Please try again after a minute.',
    },
  },
});

export const parseLimiter = rateLimit({
  windowMs: RATE_LIMIT_POLICY.windowMs,
  max: RATE_LIMIT_POLICY.parseMax,
  skip: isTestRequest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'AI parse rate limit reached. Please wait a minute before analyzing more messages.',
    },
  },
});

export const publicLimiter = rateLimit({
  windowMs: RATE_LIMIT_POLICY.windowMs,
  max: RATE_LIMIT_POLICY.publicMax,
  skip: isTestRequest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests to public page. Please wait a minute.',
    },
  },
});

export const matchQuickLimiter = rateLimit({
  windowMs: RATE_LIMIT_POLICY.windowMs,
  max: RATE_LIMIT_POLICY.matchQuickMax,
  skip: isTestRequest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many match evaluation requests. Please slow down.',
    },
  },
});

export const inquiryLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  skip: isTestRequest,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many inquiries submitted. Please wait a minute before submitting again.',
    },
  },
});


