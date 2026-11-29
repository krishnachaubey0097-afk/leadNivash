import type { CashfreeBillingMode, CashfreePlanCode } from './cashfree';

const CHECKOUT_INTENT_KEY = 'leadnivash_pending_checkout';
const INTENT_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

export interface PendingCheckoutIntent {
  planCode: CashfreePlanCode;
  mode: CashfreeBillingMode;
  createdAt: number;
}

export function saveCheckoutIntent(
  planCode: CashfreePlanCode,
  mode: CashfreeBillingMode = 'autopay'
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PendingCheckoutIntent = {
      planCode,
      mode,
      createdAt: Date.now(),
    };
    sessionStorage.setItem(CHECKOUT_INTENT_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

export function readCheckoutIntent(): PendingCheckoutIntent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CHECKOUT_INTENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCheckoutIntent;
    if (!parsed?.planCode || Date.now() - (parsed.createdAt || 0) > INTENT_MAX_AGE_MS) {
      sessionStorage.removeItem(CHECKOUT_INTENT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearCheckoutIntent(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(CHECKOUT_INTENT_KEY);
  } catch {
    // Ignore
  }
}

export function buildPaymentRedirectPath(
  planCode: CashfreePlanCode,
  mode: CashfreeBillingMode = 'autopay'
): string {
  return `/app/settings?section=subscription&pay=${encodeURIComponent(planCode)}&mode=${encodeURIComponent(mode)}`;
}
