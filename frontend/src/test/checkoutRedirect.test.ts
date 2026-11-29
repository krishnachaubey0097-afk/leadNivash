import { describe, it, expect, beforeEach } from 'vitest';
import {
  buildPaymentRedirectPath,
  clearCheckoutIntent,
  readCheckoutIntent,
  saveCheckoutIntent,
} from '../lib/checkoutIntent';

describe('Subscription Auth-First Redirect & Checkout Intent', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('builds a valid payment redirect path preserving planCode and billing mode', () => {
    const path = buildPaymentRedirectPath('yearly_trial_3299', 'autopay');
    expect(path).toBe('/app/settings?section=subscription&pay=yearly_trial_3299&mode=autopay');
  });

  it('persists, reads, and clears pending checkout intent across auth navigation', () => {
    expect(readCheckoutIntent()).toBeNull();
    saveCheckoutIntent('monthly_399', 'one_time');

    const intent = readCheckoutIntent();
    expect(intent).not.toBeNull();
    expect(intent?.planCode).toBe('monthly_399');
    expect(intent?.mode).toBe('one_time');

    clearCheckoutIntent();
    expect(readCheckoutIntent()).toBeNull();
  });
});
