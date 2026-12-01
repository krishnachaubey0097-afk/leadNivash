import { env } from '../lib/env';

// Brand constants – sourced cleanly from environment configuration
export const BRAND_NAME = env.VITE_APP_NAME || 'LeadNivash';

// Official brand support & compliance channels (never expose personal phone numbers in client bundle)
export const BRAND_CONTACT = {
  email: env.VITE_SUPPORT_EMAIL || 'contact@leadnivash.com',
  contactPath: '/contact',
  businessName: 'leadNivash',
  businessStructure: 'Sole proprietorship',
  website: 'leadnivash.com',
  effectiveDate: '2 Dec 2026',
  policyVersion: '2026-12-02',
} as const;

// Official social media channels
export const SOCIAL_LINKS = {
  x: 'https://x.com/leadnivassh',
  xHandle: '@leadnivassh',
  instagram: 'https://www.instagram.com/leadnivash?gwpx=eW9vejJrcWdxbHg=',
  linkedin: 'https://www.linkedin.com/in/leadnivash',
} as const;

// Shared subscription plan & pricing config (source of truth across Landing, Settings, and Upgrade Modal)
export const PLAN_PRICING = {
  trialDays: 14,
  monthlyRupees: 399,
  annualStandardRupees: 3999,
  annualTrialOfferRupees: 3299,
  annualDiscountRupees: 700,
  annualEffectiveMonthlyRupees: 275,
  formattedMonthly: '₹399/month',
  formattedAnnualStandard: '₹3,999/year',
  formattedAnnualOffer: '₹3,299/year',
  priceLine: '₹3,299/year during trial (₹3,999/year standard) · ₹399/month',
} as const;
