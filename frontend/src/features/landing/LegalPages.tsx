import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { PhoneInput } from '../../components/ui/PhoneInput';
import { apiClient } from '../../lib/api/client';
import {
  CheckCircle2,
  ArrowLeft,
  Mail,
  MessageCircle,
  ShieldCheck,
  Lock,
  Cookie,
  RefreshCw,
  Scale,
  AlertTriangle,
} from 'lucide-react';
import { PricingSection } from '../pricing/PricingSection';
import { SEO, SITE_URL, DEFAULT_OG_IMAGE } from '../../components/common/SEO';
import { BRAND_CONTACT, PLAN_PRICING } from '../../config/constants';
import { SocialLinks } from '../../components/ui/SocialLinks';

const LEGAL_TABS = [
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms of Service' },
  { to: '/refund', label: 'Refund Policy' },
  { to: '/disclaimer', label: 'Disclaimer' },
  { to: '/cookies', label: 'Cookie Policy' },
] as const;

interface LegalLayoutProps {
  title: string;
  seoDescription: string;
  seoKeywords?: string;
  canonicalPath: string;
  badgeIcon: React.ReactNode;
  badgeText: string;
  children: React.ReactNode;
}

const LegalDocumentLayout: React.FC<LegalLayoutProps> = ({
  title,
  seoDescription,
  seoKeywords,
  canonicalPath,
  badgeIcon,
  badgeText,
  children,
}) => (
  <main className="min-h-screen bg-bg text-text p-4 sm:p-6 max-w-4xl mx-auto space-y-6 text-xs leading-relaxed text-left">
    <SEO
      title={title}
      description={seoDescription}
      keywords={seoKeywords}
      canonicalPath={canonicalPath}
    />

    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </Link>

      <nav aria-label="Legal policies navigation" className="flex flex-wrap items-center gap-1.5">
        {LEGAL_TABS.map((tab) => {
          const active = tab.to === canonicalPath;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={
                active
                  ? 'px-2.5 py-1 rounded-full bg-ink-black text-white font-bold text-[11px]'
                  : 'px-2.5 py-1 rounded-full bg-surface border border-border text-muted hover:text-ink font-medium text-[11px]'
              }
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>

    <div className="space-y-1.5">
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[11px] border border-emerald-500/30">
        {badgeIcon}
        <span>{badgeText}</span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-black text-ink font-heading tracking-tight">
        {title}
      </h1>
      <p className="text-muted">
        Business Name: <strong>{BRAND_CONTACT.businessName}</strong> ({BRAND_CONTACT.businessStructure}) · Website:{' '}
        <span className="font-semibold text-ink">{BRAND_CONTACT.website}</span> · Effective Date:{' '}
        <strong className="text-ink">{BRAND_CONTACT.effectiveDate}</strong> · Official Contact:{' '}
        <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
          {BRAND_CONTACT.email}
        </a>
      </p>
    </div>

    <div className="space-y-6 bg-surface p-6 sm:p-8 rounded-3xl border border-border">
      {children}
    </div>
  </main>
);

/* =========================================================================
   1. PRICING PAGE
   ========================================================================= */
export const PricingPage: React.FC = () => {
  const pricingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'LeadNivash Broker OS Pro',
    description:
      'Real estate broker CRM, WhatsApp AI listing extractor, instant buyer matching engine, and Pan-India stamp duty calculators.',
    image: DEFAULT_OG_IMAGE,
    brand: {
      '@type': 'Brand',
      name: 'leadNivash',
    },
    offers: [
      {
        '@type': 'Offer',
        name: '14-Day Free Trial',
        price: '0',
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/register`,
      },
      {
        '@type': 'Offer',
        name: 'Monthly Plan',
        price: String(PLAN_PRICING.monthlyRupees),
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/pricing`,
      },
      {
        '@type': 'Offer',
        name: 'Yearly Plan (Trial Upgrade Offer)',
        price: String(PLAN_PRICING.annualTrialOfferRupees),
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/pricing`,
      },
      {
        '@type': 'Offer',
        name: 'Yearly Plan (Standard)',
        price: String(PLAN_PRICING.annualStandardRupees),
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        url: `${SITE_URL}/pricing`,
      },
    ],
  };

  return (
    <main className="min-h-screen bg-cream text-ink-700 p-4 sm:p-6 max-w-5xl mx-auto space-y-6 text-left">
      <SEO
        title="Pricing Plans & Real Estate CRM Subscriptions"
        description="Start your 14-day free LeadNivash trial. Transparent pricing at ₹399/month or ₹3,299/year for Indian Real Estate CRM, Property Dealer Software, and Broker Management Software."
        keywords="LeadNivash pricing, Lead Nivash pricing, Lead Nivesh CRM plans, Real Estate CRM pricing India, Property Dealer Software plans, Broker Management Software India, Lead Management Software INR"
        canonicalPath="/pricing"
        ogType="product"
        jsonLd={[
          pricingJsonLd,
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'Pricing', item: `${SITE_URL}/pricing` },
            ],
          },
        ]}
      />
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </Link>

      <PricingSection showTitle={true} headingAs="h1" />
    </main>
  );
};

/* =========================================================================
   2. PRIVACY POLICY PAGE
   ========================================================================= */
const SUBPROCESSORS = [
  {
    provider: 'Vercel Inc.',
    purpose: 'Frontend hosting, global CDN delivery, and anonymous performance monitoring (Vercel Speed Insights)',
    scope: 'HTTP request telemetry, performance metrics, IP/browser metadata',
  },
  {
    provider: 'Render Services, Inc.',
    purpose: 'Backend API application server hosting',
    scope: 'Authenticated API requests and operational diagnostic logs',
  },
  {
    provider: 'MongoDB, Inc. (MongoDB Atlas)',
    purpose: 'Primary database storage, tenant records, and encrypted backups',
    scope: 'Account, property, buyer, inquiry, consent, and payment reference records',
  },
  {
    provider: 'Cloudinary Ltd.',
    purpose: 'Property image and video hosting (when media uploads are used)',
    scope: 'Uploaded property photographs and walkthrough videos',
  },
  {
    provider: 'Cashfree Payments India Pvt. Ltd.',
    purpose: 'Subscription checkout, UPI/Card processing, and AutoPay recurring mandates',
    scope: 'Order IDs, payment status, billing details, and mandate references',
  },
  {
    provider: 'Google LLC',
    purpose: 'Google OAuth sign-in authentication and optional aggregated site analytics (GA4, when enabled)',
    scope: 'Verified Google account profile (on OAuth sign-in) and anonymous usage metrics where consented',
  },
  {
    provider: 'Resend Inc. / Hostinger / Configured Email Provider',
    purpose: 'Transactional verification OTPs, password resets, billing receipts, and business support email routing',
    scope: 'Recipient email address, verification/reset/receipt notification content, and DNS email routing',
  },
  {
    provider: 'AI Extraction Providers (e.g., Google Gemini / OpenAI, when enabled)',
    purpose: 'Automated parsing of user-pasted property and buyer messages',
    scope: 'Message text explicitly submitted to extraction tools',
  },
] as const;

export const PrivacyPage: React.FC = () => (
  <LegalDocumentLayout
    title="1. Privacy Policy"
    seoDescription="Learn how leadNivash collects, uses, protects, and retains real-estate broker, property, buyer, and payment information."
    seoKeywords="LeadNivash privacy policy, Owner Vault data protection India, real estate CRM security, DPDPA compliance real estate SaaS"
    canonicalPath="/privacy"
    badgeIcon={<Lock className="w-3.5 h-3.5 text-emerald-600" />}
    badgeText="Effective Date: 2 Dec 2026 · Privacy & Workspace Protection"
  >
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.1 Introduction</h2>
      <p className="text-muted">
        Welcome to leadNivash, a software-as-a-service (SaaS) platform designed to help real-estate brokers and property consultants manage property listings, buyer requirements, client information and related business activities.
      </p>
      <p className="text-muted">
        This Privacy Policy explains what information may be collected, how it is used, how it is protected and when it may be shared. By using leadNivash, you acknowledge that you have read this Privacy Policy.
      </p>
    </section>

    <section className="space-y-3">
      <h2 className="text-sm font-bold text-ink">1.2 Information We Collect</h2>
      <p className="text-muted">Depending on the features you use, we may collect:</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <strong className="text-ink block">Account Information</strong>
          <ul className="list-disc pl-4 space-y-1 text-slate-700">
            <li>Name and contact details.</li>
            <li>Email address and mobile number.</li>
            <li>Authentication and account information.</li>
            <li>Agency or business details voluntarily provided.</li>
          </ul>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <strong className="text-ink block">Property Information</strong>
          <ul className="list-disc pl-4 space-y-1 text-slate-700">
            <li>Property descriptions, prices, locations and specifications.</li>
            <li>Property photographs and videos.</li>
            <li>Owner contact information entered into your private workspace.</li>
          </ul>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <strong className="text-ink block">Buyer &amp; Client Information</strong>
          <ul className="list-disc pl-4 space-y-1 text-slate-700">
            <li>Buyer names and contact numbers.</li>
            <li>Budgets, property preferences and requirements.</li>
            <li>Inquiry messages and notes.</li>
            <li>Information submitted through lead forms.</li>
          </ul>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <strong className="text-ink block">Technical, Security &amp; Payment Information</strong>
          <ul className="list-disc pl-4 space-y-1 text-slate-700">
            <li>Login records and session information.</li>
            <li>Device, browser and IP information where collected.</li>
            <li>Consent records and policy versions.</li>
            <li>Error, diagnostic and service-usage information.</li>
            <li>Payment references, subscription status and transaction identifiers (raw card details or UPI PIN are never stored).</li>
          </ul>
        </div>
      </div>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.3 How We Use Information</h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-700">
        <li>Create and manage user accounts.</li>
        <li>Provide property and buyer management features.</li>
        <li>Process and organize broker inquiries.</li>
        <li>Generate property summaries, exports and flyers.</li>
        <li>Provide matching and calculation tools.</li>
        <li>Process subscriptions and payments.</li>
        <li>Send account verification and security messages.</li>
        <li>Prevent fraud, unauthorized access and misuse.</li>
        <li>Improve platform reliability and performance.</li>
        <li>Respond to support and privacy requests.</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.4 Broker Responsibility for Uploaded Data</h2>
      <p className="text-muted">
        Brokers are responsible for ensuring they have the necessary lawful authority to upload and use buyer, owner and other third-party personal information. You must not upload information unlawfully or use leadNivash to send unsolicited or unauthorized communications.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.5 Private Workspace and Owner Information</h2>
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-500/30 space-y-1.5">
        <div className="flex items-center gap-2 text-emerald-800 font-bold">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Tenant-Isolated Workspace Design</span>
        </div>
        <p className="text-[11px] text-emerald-900 leading-relaxed">
          Property owner contact details and other confidential information entered into a broker&apos;s private workspace are intended for that broker&apos;s authorized use. We design the platform to restrict access to another user&apos;s private workspace. However, we do not promise absolute security or that unauthorized access is impossible. Users must protect their login credentials and report suspected unauthorized access promptly.
        </p>
      </div>
    </section>

    <section className="space-y-3">
      <h2 className="text-sm font-bold text-ink">1.6 Third-Party Service Providers &amp; Current Subprocessor Register</h2>
      <p className="text-muted">
        We use trusted third-party service providers for cloud hosting, database storage and backups, property media storage, payment processing, authentication, email delivery, and analytics/performance monitoring. Third-party providers process information according to their own terms and privacy policies.
      </p>
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead className="bg-slate-50 text-ink font-bold">
            <tr>
              <th className="p-2.5 border-b border-slate-200">Subprocessor</th>
              <th className="p-2.5 border-b border-slate-200">Service Role</th>
              <th className="p-2.5 border-b border-slate-200">Data Scope</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {SUBPROCESSORS.map((sub) => (
              <tr key={sub.provider}>
                <td className="p-2.5 font-semibold text-ink align-top whitespace-nowrap">{sub.provider}</td>
                <td className="p-2.5 align-top">{sub.purpose}</td>
                <td className="p-2.5 align-top">{sub.scope}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.7 Data Retention</h2>
      <p className="text-muted">
        We retain information for as long as reasonably necessary to provide the service, maintain accounts, meet legal obligations, resolve disputes, prevent fraud and maintain security. When an account is deleted, information will be deleted or anonymized according to the applicable retention process and legal requirements. Backup copies may remain temporarily until their scheduled deletion or rotation.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.8 Your Privacy Requests</h2>
      <p className="text-muted">
        You may contact us at{' '}
        <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
          {BRAND_CONTACT.email}
        </a>{' '}
        to request access to personal information, correction of inaccurate information, deletion of information, information about processing and sharing, or assistance with account-related privacy requests. We may need to verify your identity before processing a request.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.9 Security</h2>
      <p className="text-muted">
        We use appropriate technical and organizational safeguards intended to protect information against unauthorized access, alteration, disclosure and destruction. No online service can guarantee complete security. Users should use strong passwords and protect their devices and accounts.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.10 Children&apos;s Privacy</h2>
      <p className="text-muted">
        leadNivash is intended for adults aged 18 and above and is not designed for children.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">1.11 Changes to This Policy &amp; 1.12 Contact</h2>
      <p className="text-muted">
        We may update this Privacy Policy when our services, legal obligations or data practices change. Material changes will be communicated through appropriate platform notices. For privacy questions or requests, email{' '}
        <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
          {BRAND_CONTACT.email}
        </a>.
      </p>
    </section>
  </LegalDocumentLayout>
);

/* =========================================================================
   3. TERMS OF SERVICE PAGE
   ========================================================================= */
export const TermsPage: React.FC = () => (
  <LegalDocumentLayout
    title="2. Terms of Service"
    seoDescription="Commercial SaaS agreement, acceptable use rules, liability terms, and Indian governing law for leadNivash."
    seoKeywords="LeadNivash terms of service, real estate SaaS terms India, broker software agreement"
    canonicalPath="/terms"
    badgeIcon={<Scale className="w-3.5 h-3.5 text-emerald-600" />}
    badgeText="Effective Date: 2 Dec 2026 · Commercial SaaS Terms"
  >
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.1 Acceptance</h2>
      <p className="text-muted">
        These Terms govern your use of leadNivash. By registering for an account, signing in (including clicking &ldquo;Continue with Google&rdquo;, Email OTP, or Password sign-in), or accessing or using the platform, you confirm that you have read and agree to these Terms, the <Link to="/privacy" className="text-emerald-700 font-semibold underline">Privacy Policy</Link>, <Link to="/refund" className="text-emerald-700 font-semibold underline">Refund and Cancellation Policy</Link>, and <Link to="/disclaimer" className="text-emerald-700 font-semibold underline">Platform Disclaimer</Link>. You must be at least 18 years old and legally capable of entering into a binding agreement.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.2 Nature of the Service</h2>
      <p className="text-muted">
        leadNivash provides software tools for real-estate brokers and property consultants, including property inventory management, buyer and client management, inquiry organization, message extraction and processing tools, property matching assistance, property flyer generation, and business calculators and related utilities. leadNivash is a software provider; it is not itself a real-estate broker, property owner, buyer, seller, legal adviser or title-verification agency.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.3 No Property Verification Guarantee</h2>
      <p className="text-muted">
        leadNivash does not independently guarantee property ownership or title, legal validity of property documents, RERA registration or broker credentials, accuracy of property descriptions, absence of disputes, liens or encumbrances, or accuracy of information uploaded by users. Users must independently verify property and transaction information before relying on it.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.4 User Responsibilities</h2>
      <ul className="list-disc pl-5 space-y-1 text-slate-700">
        <li>Provide accurate account information and protect your login credentials.</li>
        <li>Upload information only when you have the lawful authority to do so.</li>
        <li>Respect the privacy rights of buyers, owners and other individuals.</li>
        <li>Avoid fraudulent, misleading or unlawful listings, spam, harassment and unauthorized communications.</li>
        <li>Not attempt to access another user&apos;s account or data, or interfere with platform security or infrastructure.</li>
      </ul>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.5 Data Ownership</h2>
      <p className="text-muted">
        You retain your rights in the information and content you upload. You grant leadNivash a limited permission to host, process, store, back up and display that content as necessary to provide the service and perform actions you request. This permission does not transfer ownership of your data to leadNivash.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.6 AI and Automated Features</h2>
      <p className="text-muted">
        Automated extraction, matching and calculation features may produce incomplete or inaccurate results. You must review extracted information and matching results before saving, sharing or relying on them. A matching score is an algorithmic indication, not a guarantee that a property is suitable for a buyer.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.7 Subscription and Payments</h2>
      <p className="text-muted">
        Available plans, prices, taxes, billing intervals and applicable promotional offers will be displayed at checkout. Where recurring billing or AutoPay is offered, the applicable renewal terms and authorization requirements will be disclosed during the payment process. Users may cancel future renewals through the available account settings or applicable payment-provider process. Cancellation does not automatically mean that an already completed payment will be refunded. See our{' '}
        <Link to="/refund" className="underline font-bold text-emerald-700">Refund and Cancellation Policy</Link>.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.8 Suspension and Termination</h2>
      <p className="text-muted">
        We may restrict or suspend accounts where reasonably necessary to address fraud, unlawful activity, security risks, abuse, payment issues or material violations of these Terms. Where appropriate and legally permitted, we will provide notice and an opportunity to resolve the issue.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.9 Third-Party Services</h2>
      <p className="text-muted">
        Some features depend on external providers, including hosting, authentication, payment and communication services. Their availability and performance may be outside our direct control.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.10 Limitation of Liability &amp; 2.11 Indemnification</h2>
      <p className="text-muted">
        The platform is provided on an &ldquo;as available&rdquo; basis. To the maximum extent permitted by applicable law, leadNivash will not be liable for indirect or consequential losses, lost commissions, lost business opportunities, inaccurate user-uploaded information or third-party service interruptions. Nothing in these Terms excludes liability that cannot legally be excluded or restricted, and any financial limitation of liability is subject to applicable mandatory law. You are responsible for claims arising from your unlawful use of the platform, unauthorized uploads, misleading listings or violation of another person&apos;s rights, subject to applicable law.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">2.12 Governing Law &amp; Jurisdiction · 2.13 Contact</h2>
      <p className="text-muted">
        These Terms are governed by the laws of India. Subject to applicable mandatory consumer-protection and statutory jurisdiction rules, any dispute arising out of or in connection with these Terms shall be subject to the competent courts in Haryana, India. For questions about these Terms, contact{' '}
        <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
          {BRAND_CONTACT.email}
        </a>.
      </p>
    </section>
  </LegalDocumentLayout>
);

/* =========================================================================
   4. REFUND AND CANCELLATION POLICY PAGE
   ========================================================================= */
export const RefundPolicyPage: React.FC = () => (
  <LegalDocumentLayout
    title="3. Refund and Cancellation Policy"
    seoDescription="Clear subscription billing, free trial rules, renewal cancellation, and refund request procedures for leadNivash."
    seoKeywords="LeadNivash refund policy, subscription cancellation real estate CRM India"
    canonicalPath="/refund"
    badgeIcon={<RefreshCw className="w-3.5 h-3.5 text-emerald-600" />}
    badgeText="Effective Date: 2 Dec 2026 · Transparent Billing & Cancellation"
  >
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">3.1 Subscription Information &amp; 3.2 Free Trial</h2>
      <p className="text-muted">
        Subscription plans, prices, billing intervals and applicable taxes are displayed before payment. Please review the checkout details carefully before completing a purchase. Where a free trial is offered, its duration, eligibility and any conditions will be displayed during registration or activation. A free trial does not automatically mean that a paid subscription has started.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">3.3 Subscription Renewal &amp; 3.4 Cancellation</h2>
      <p className="text-muted">
        If a plan includes automatic renewal, the renewal frequency, amount and authorization conditions will be disclosed before payment authorization. You are responsible for cancelling future renewals before the applicable renewal date if you do not wish to continue.
      </p>
      <p className="text-muted">
        You may cancel future subscription renewals through the available account settings or applicable payment-provider mechanism. Unless otherwise stated, cancellation stops future renewals and does not automatically reverse an already completed billing transaction. Access to paid features continues until the end of the current paid subscription period, subject to applicable plan terms.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">3.5 Refund Requests</h2>
      <p className="text-muted">Refund requests are evaluated fairly according to:</p>
      <ul className="list-disc pl-5 space-y-1 text-slate-700">
        <li>The plan purchased and date of purchase.</li>
        <li>The reason for the request and any applicable promotional conditions.</li>
        <li>Applicable consumer-protection and other mandatory laws.</li>
      </ul>
      <p className="text-muted">
        We do not promise that every completed payment is automatically refundable. However, duplicate charges, verified payment-processing errors and other legally refundable transactions will be addressed appropriately.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">3.6 How to Request a Refund</h2>
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-slate-700">
        <p>
          Email:{' '}
          <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
            {BRAND_CONTACT.email}
          </a>
        </p>
        <p>Please include: registered email address, transaction or payment reference, subscription plan, date of payment, and reason for the request.</p>
        <p className="font-semibold text-amber-800">
          Security reminder: Never send passwords, OTPs, full card numbers or UPI PINs.
        </p>
      </div>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">3.7 Refund Processing &amp; 3.8 Policy Changes</h2>
      <p className="text-muted">
        Approved refunds are initiated through the original payment method or applicable payment provider; actual credit timelines depend on the bank or payment provider. Changes to subscription and refund conditions will be communicated through the platform or relevant checkout disclosures.
      </p>
    </section>
  </LegalDocumentLayout>
);

/* =========================================================================
   5. DISCLAIMER PAGE
   ========================================================================= */
export const DisclaimerPage: React.FC = () => (
  <LegalDocumentLayout
    title="4. Platform Disclaimer"
    seoDescription="Important legal disclaimer regarding property information, AI extraction, property matching, calculators, and business outcomes on leadNivash."
    seoKeywords="LeadNivash disclaimer, AI property matching notice, stamp duty calculator disclaimer"
    canonicalPath="/disclaimer"
    badgeIcon={<AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
    badgeText="Effective Date: 2 Dec 2026 · Important Service & Regulatory Notice"
  >
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">4.1 Software Service Only</h2>
      <p className="text-muted">
        leadNivash is a software platform designed to support real-estate brokers and property consultants. It does not act as a real-estate agent, legal adviser, financial adviser, property valuer or title-verification service.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">4.2 Property Information</h2>
      <p className="text-muted">
        Property details, prices, descriptions, owner information and documents are generally supplied by users or other sources. Users must independently verify information before making business or transaction decisions.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">4.3 AI and Message Extraction &amp; 4.4 Property Matching</h2>
      <p className="text-muted">
        Automated tools may extract names, prices, locations, budgets and requirements from text or voice content, which may contain errors, omissions or incorrect interpretations. Users must review and correct extracted information before relying on it. Buyer-property matching results are generated using available information and platform logic and are not professional property recommendations, appraisals or guarantees of a successful transaction.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">4.5 Calculators and Estimates</h2>
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-1.5">
        <p className="text-[11px] text-amber-900 leading-relaxed">
          Stamp duty, registration charges, EMI, land-unit conversions and similar tools provide estimates or informational calculations. Actual amounts may vary based on government notifications, local rules, property characteristics, lender terms and other circumstances. Always verify official amounts with the relevant authority or financial institution.
        </p>
      </div>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">4.6 Third-Party Availability &amp; 4.7 No Guarantee of Business Results</h2>
      <p className="text-muted">
        Some platform functions depend on external infrastructure, internet connectivity, payment providers and other services whose uninterrupted availability cannot be guaranteed. leadNivash does not guarantee property sales, rentals, commissions, buyer conversions, revenue or any particular commercial outcome. Users remain responsible for their business decisions and transactions.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">4.8 Contact</h2>
      <p className="text-muted">
        For questions about this Disclaimer, contact{' '}
        <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
          {BRAND_CONTACT.email}
        </a>.
      </p>
    </section>
  </LegalDocumentLayout>
);

/* =========================================================================
   6. COOKIE AND WEB STORAGE POLICY PAGE
   ========================================================================= */
export const CookiePolicyPage: React.FC = () => (
  <LegalDocumentLayout
    title="5. Cookie and Web Storage Policy"
    seoDescription="Disclosure of essential cookies, browser storage, and Vercel Speed Insights performance telemetry used by leadNivash."
    seoKeywords="LeadNivash cookie policy, browser storage telemetry analytics"
    canonicalPath="/cookies"
    badgeIcon={<Cookie className="w-3.5 h-3.5 text-emerald-600" />}
    badgeText="Effective Date: 2 Dec 2026 · Cookies, Web Storage & Performance"
  >
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">5.1 Introduction &amp; 5.2 Essential Technologies</h2>
      <p className="text-muted">
        leadNivash may use cookies, browser storage and similar technologies to operate the platform, maintain sessions, remember preferences and improve reliability, including authentication and session management, security and fraud prevention, remembering user preferences, maintaining selected display settings, recording consent and policy versions, and supporting essential application functions.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">5.3 Browser Storage</h2>
      <p className="text-muted">
        The platform may use local storage or session storage for selected preferences and application functions. Clearing browser storage may remove saved preferences or sign you out.
      </p>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">5.4 Performance Monitoring &amp; Analytics</h2>
      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-slate-700">
        <strong className="text-ink block">Vercel Speed Insights &amp; Optional Google Analytics (GA4)</strong>
        <p>
          We use <strong>Vercel Speed Insights</strong> (Vercel Inc.) to measure application speed, Core Web Vitals, route latency, and technical performance across devices and browsers so we can diagnose slowdowns and errors. When enabled with cookie preferences permitting analytics, <strong>Google Analytics 4</strong> (Google LLC) may also record aggregated page views and traffic sources to help improve discoverability. Selecting &ldquo;Essential Only&rdquo; disables optional analytics tracking. We never sell personal data to advertisers.
        </p>
      </div>
    </section>

    <section className="space-y-2">
      <h2 className="text-sm font-bold text-ink">5.5 Managing Cookies, 5.6 Changes &amp; 5.7 Contact</h2>
      <p className="text-muted">
        Users can manage or delete cookies through their browser settings; disabling essential cookies or browser storage may affect login and other platform functionality. This Policy may be updated as our technical implementation changes. For questions about cookies and browser storage, contact{' '}
        <a href={`mailto:${BRAND_CONTACT.email}`} className="font-bold text-emerald-700 hover:underline">
          {BRAND_CONTACT.email}
        </a>.
      </p>
    </section>
  </LegalDocumentLayout>
);

/* =========================================================================
   7. CONTACT FOUNDER & SUPPORT PAGE
   ========================================================================= */
export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [agency, setAgency] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) return;

    if (!consentAccepted) {
      setErrorMsg('Please agree to the privacy consent to submit your message.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      await apiClient.post('/public/contact', {
        name,
        phone,
        email: email || undefined,
        agencyName: agency || undefined,
        message,
        website: honeypot,
      });
      setSubmitted(true);
    } catch (err: any) {
      console.warn('Contact inquiry submission failed:', err);
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Could not submit contact request. Please check your network and phone number.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-bg text-text p-4 sm:p-6 max-w-xl mx-auto space-y-6 text-left">
      <SEO
        title="Contact Support & Real Estate CRM Helpdesk"
        description="Connect with the LeadNivash onboarding and support team via email or inquiry form for Real Estate Broker Software and Property Dealer CRM workspace setup."
        keywords="LeadNivash contact support, Lead Nivash support, Real Estate Broker Software demo India, Property Dealer Software onboarding, Broker Management Software helpdesk, contact@leadnivash.com"
        canonicalPath="/contact"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Contact', item: `${SITE_URL}/contact` },
          ],
        }}
      />
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Home
      </Link>

      <div>
        <h1 className="text-2xl font-black text-ink font-heading tracking-tight">
          Contact Founder &amp; Support
        </h1>
        <p className="text-xs text-muted mt-1">
          Have questions about the platform, onboarding, billing, or custom agency setups? Connect with our team directly.
        </p>
      </div>

      {/* Direct Contact Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <a
          href={`mailto:${BRAND_CONTACT.email}`}
          className="p-3.5 rounded-2xl bg-white border border-border/80 shadow-2xs hover:border-emerald-500/40 flex items-center gap-2.5 text-xs font-bold text-ink transition"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-muted block uppercase font-bold">Official Email Support</span>
            <span className="truncate block">{BRAND_CONTACT.email}</span>
          </div>
        </a>

        <a
          href="#contact-inquiry-form"
          className="p-3.5 rounded-2xl bg-white border border-border/80 shadow-2xs hover:border-emerald-500/40 flex items-center gap-2.5 text-xs font-bold text-ink transition"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <MessageCircle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] text-muted block uppercase font-bold">Support &amp; Demo Desk</span>
            <span>Request Callback Below</span>
          </div>
        </a>
      </div>

      {/* Social Media Channels */}
      <div className="p-4 rounded-2xl bg-white border border-border/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
            Connect With Us
          </span>
          <span className="text-xs text-slate-600">
            Follow product updates, broker tips &amp; releases on official channels
          </span>
        </div>
        <SocialLinks variant="light" showLabels />
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {submitted ? (
        <div className="p-6 bg-emerald-50 border border-emerald-500/30 rounded-3xl space-y-2 text-center text-xs">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
          <h2 className="text-base font-black text-ink font-heading">Message Received</h2>
          <p className="text-muted max-w-sm mx-auto">
            Thank you for reaching out! Our team will review your inquiry and follow up promptly.
          </p>
        </div>
      ) : (
        <form
          id="contact-inquiry-form"
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 bg-surface border border-border rounded-3xl space-y-3.5 shadow-sm"
        >
          <Input
            label="Your Name *"
            id="contact-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <PhoneInput
            label="WhatsApp Number *"
            required
            value={phone}
            onChange={setPhone}
          />
          <Input
            label="Email Address"
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="Agency / Firm Name"
            id="contact-agency"
            value={agency}
            onChange={(e) => setAgency(e.target.value)}
          />

          {/* Honeypot field (hidden from real users) */}
          <input
            type="text"
            name="website"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          <div className="space-y-1">
            <label htmlFor="contact-msg" className="block text-xs font-semibold text-text uppercase">
              Message *
            </label>
            <textarea
              id="contact-msg"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we assist your agency?"
              className="w-full bg-surface border border-border rounded-xl p-3 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600">
            <input
              type="checkbox"
              id="contact-consent"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="contact-consent">
              I agree to the{' '}
              <Link to="/privacy" className="text-emerald-700 underline font-semibold">
                Privacy Policy
              </Link>{' '}
              and consent to being contacted regarding this inquiry.
            </label>
          </div>

          <Button
            type="submit"
            pill
            isLoading={loading}
            className="w-full font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
          >
            Send Message
          </Button>
        </form>
      )}
    </main>
  );
};
