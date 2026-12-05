const SITE_URL = process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://leadnivash.com';
const SITE_NAME = 'LeadNivash';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;
const BACKEND_URL = process.env.BACKEND_URL || process.env.API_ORIGIN || 'https://leadnivash.onrender.com';

const ROUTE_META = {
  '/': {
    title: 'LeadNivash | Real Estate CRM & Broker Management Software',
    description:
      'LeadNivash (Lead Nivash / Lead Nivesh) is India’s Real Estate CRM, Lead Management Software, and Property Dealer Business Management Software—parse WhatsApp enquiries, match buyers, and protect owner contacts.',
    keywords:
      'LeadNivash, Lead Nivash, Lead Nivesh, LeadNivesh, Real Estate CRM, Lead Management Software, Real Estate Broker Software, Property Dealer Software, Real Estate Business Management Software, Broker Management Software, WhatsApp property parser, Pan-India stamp duty calculator',
    ogType: 'website',
  },
  '/pricing': {
    title: 'Pricing Plans & High-ROI Subscriptions | LeadNivash',
    description:
      'Start your 14-day free LeadNivash trial. Transparent pricing at ₹399/month or ₹3,299/year for Indian real estate brokers and property agencies.',
    keywords:
      'LeadNivash pricing, real estate CRM pricing India, property broker software plans INR, 14 day free trial property dealer CRM',
    ogType: 'product',
  },
  '/contact': {
    title: 'Contact Support & Helpdesk | LeadNivash',
    description:
      'Connect with the LeadNivash onboarding and support team via email or inquiry desk for real estate broker workspace setup.',
    keywords: 'LeadNivash contact, real estate CRM demo India, broker onboarding helpdesk',
    ogType: 'website',
  },
  '/privacy': {
    title: 'Privacy Policy & Owner Vault Isolation | LeadNivash',
    description:
      'Read how LeadNivash protects private owner phone numbers, broker client leads, and encrypted data under India DPDPA 2023 guidelines.',
    keywords: 'LeadNivash privacy policy, Owner Vault data isolation, real estate CRM security India',
    ogType: 'website',
  },
  '/terms': {
    title: 'Terms of Service | LeadNivash',
    description:
      'Commercial broker agreement, acceptable use terms, and workspace rules for using LeadNivash real estate SaaS in India.',
    keywords: 'LeadNivash terms of service, real estate SaaS broker agreement India',
    ogType: 'website',
  },
  '/refund': {
    title: 'Refund and Cancellation Policy | leadNivash',
    description:
      'Subscription billing, free trial rules, renewal cancellation, and refund request procedures for leadNivash.',
    keywords: 'LeadNivash refund policy, subscription cancellation real estate CRM',
    ogType: 'website',
  },
  '/disclaimer': {
    title: 'Platform Disclaimer | leadNivash',
    description:
      'Important legal disclaimer regarding property verification, AI extraction, buyer matching, calculators, and business results on leadNivash.',
    keywords: 'LeadNivash disclaimer, AI property matching notice',
    ogType: 'website',
  },
  '/cookies': {
    title: 'Cookie and Web Storage Policy | leadNivash',
    description:
      'Details on essential cookies, browser storage, and performance monitoring used by leadNivash.',
    keywords: 'LeadNivash cookie policy, browser storage telemetry',
    ogType: 'website',
  },
  '/login': {
    title: 'Broker Workspace Login | LeadNivash',
    description:
      'Sign in to your LeadNivash broker workspace to manage property listings, buyer requirements, and instant matching.',
    keywords: 'LeadNivash login, real estate broker workspace sign in',
    ogType: 'website',
  },
  '/register': {
    title: 'Start Your 14-Day Free Broker Trial | LeadNivash',
    description:
      'Create your LeadNivash broker account for AI WhatsApp listing extraction, instant buyer matching, and branded flyers.',
    keywords: 'LeadNivash register, 14 day free real estate CRM trial India',
    ogType: 'website',
  },
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRupees(paise) {
  if (!paise || Number.isNaN(Number(paise))) return '';
  const rupees = Number(paise) / 100;
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${Math.round(rupees).toLocaleString('en-IN')}`;
}

export default async function handler(req, res) {
  const urlObj = new URL(req.url || '/', SITE_URL);
  let routePath = urlObj.searchParams.get('path') || '/';
  if (!routePath.startsWith('/')) routePath = `/${routePath}`;

  let meta = ROUTE_META[routePath] || ROUTE_META['/'];
  let image = DEFAULT_IMAGE;
  const canonicalUrl = `${SITE_URL}${routePath === '/' ? '/' : routePath}`;

  // Dynamic metadata for shared broker lead intake forms (/form/:brokerId)
  if (routePath.startsWith('/form/')) {
    const formBrokerId = routePath.slice('/form/'.length).split('/')[0];
    meta = {
      title: 'Share Your Property Requirement or Listing | LeadNivash',
      description:
        'Submit your buying requirement or property listing details directly to your verified property advisor.',
      ogType: 'website',
    };

    if (formBrokerId && /^[0-9a-fA-F]{24}$/.test(formBrokerId)) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);
        const apiRes = await fetch(
          `${BACKEND_URL}/api/v1/public/lead-form/${encodeURIComponent(formBrokerId)}`,
          { signal: controller.signal }
        );
        clearTimeout(timeout);
        if (apiRes.ok) {
          const json = await apiRes.json();
          const profile = json?.data || json;
          if (profile?.agencyName) {
            meta = {
              title: `${profile.agencyName} — Property Requirement & Listing Form | LeadNivash`,
              description: `Looking to buy or sell in ${profile.city || 'India'}? Share your requirement in 30 seconds directly with ${profile.agencyName}.`,
              ogType: 'website',
            };
          }
        }
      } catch {
        // Fallback safely if backend is waking
      }
    }
  }

  // Dynamic metadata + photo preview for shared public property flyers (/flyer/:id)
  if (routePath.startsWith('/flyer/')) {
    const flyerId = routePath.slice('/flyer/'.length).split('/')[0];
    meta = {
      title: 'Verified Property Flyer | LeadNivash',
      description: 'View verified property pricing, photos, area details, and book a site visit directly with the broker on LeadNivash.',
      ogType: 'website',
    };

    if (flyerId && /^[a-zA-Z0-9_-]{4,64}$/.test(flyerId)) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);
        const apiRes = await fetch(`${BACKEND_URL}/api/v1/properties/${encodeURIComponent(flyerId)}`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (apiRes.ok) {
          const json = await apiRes.json();
          const p = json?.data || json;
          if (p?.title) {
            const priceText = formatRupees(p.priceDemandPaise);
            const sizeText = p.size?.value ? `${p.size.value} ${String(p.size.unit || '').toUpperCase()}` : '';
            meta = {
              title: `${p.title} — ${p.locality || 'India'} | LeadNivash`,
              description: [p.title, sizeText, p.locality, p.city, priceText].filter(Boolean).join(' · '),
              ogType: 'website',
            };
            if (p.photos?.[0]?.url) {
              image = p.photos[0].url;
            }
          }
        }
      } catch {
        // Fallback to safe static flyer metadata if backend is waking
      }
    }
  }

  const titleEsc = escapeHtml(meta.title);
  const descEsc = escapeHtml(meta.description);
  const imageEsc = escapeHtml(image);
  const canonicalEsc = escapeHtml(canonicalUrl);

    const keywordsAttr = escapeHtml(
      meta.keywords ||
        'real estate broker CRM India, property dealer software India, WhatsApp property parser, buyer matching engine, Pan-India stamp duty calculator, LeadNivash'
    );
    const structuredData = [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'LeadNivash',
        alternateName: ['leadNivash', 'Lead Nivesh', 'LeadNivesh', 'LeadNivash Broker OS'],
        url: `${SITE_URL}/`,
        inLanguage: 'en-IN',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'LeadNivash',
        alternateName: ['leadNivash', 'Lead Nivesh', 'LeadNivesh'],
        url: `${SITE_URL}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/favicon-192x192.png`,
          width: 192,
          height: 192,
        },
        email: 'contact@leadnivash.com',
        sameAs: [
          'https://x.com/leadnivassh',
          'https://www.instagram.com/leadnivash',
          'https://www.linkedin.com/in/leadnivash',
        ],
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Panipat',
          addressRegion: 'Haryana',
          addressCountry: 'IN',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'LeadNivash — Real Estate CRM & Broker Management Software',
        alternateName: ['LeadNivash Broker OS', 'Lead Nivash', 'Lead Nivesh'],
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Real Estate CRM, Lead Management Software, Property Dealer Software',
        operatingSystem: 'Web',
        inLanguage: 'en-IN',
        url: `${SITE_URL}/`,
        screenshot: DEFAULT_IMAGE,
        featureList: [
          'AI WhatsApp property and buyer requirement parser',
          'Instant algorithmic buyer-to-property matching',
          'Owner Vault Data Isolation',
          'One-click Masked Marketing Property Flyers',
          'Pan-India Stamp Duty & Circle Rate Calculator',
          'Land Unit Converter (Gaj, Bigha, Marla, Kanal, Biswa)',
        ],
        description:
          'AI-powered WhatsApp real estate broker CRM for property listings, instant buyer matching, branded flyers, and Pan-India property calculators.',
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: '0',
          highPrice: '3999',
          offerCount: '4',
        },
      },
    ];

  const html = `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" href="${SITE_URL}/favicon.ico" sizes="48x48" />
    <link rel="icon" type="image/png" sizes="48x48" href="${SITE_URL}/favicon-48x48.png" />
    <link rel="icon" type="image/png" sizes="96x96" href="${SITE_URL}/favicon-96x96.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="${SITE_URL}/favicon-192x192.png" />
    <link rel="icon" type="image/svg+xml" href="${SITE_URL}/favicon.svg" />
    <link rel="apple-touch-icon" sizes="180x180" href="${SITE_URL}/apple-touch-icon.png" />
    <link rel="manifest" href="${SITE_URL}/site.webmanifest" />
    <meta name="application-name" content="${SITE_NAME}" />
    <meta name="author" content="${SITE_NAME}" />
    <meta name="language" content="en-IN" />
    <meta name="geo.region" content="IN" />
    <meta name="geo.placename" content="India" />
    <title>${titleEsc}</title>
    <meta name="description" content="${descEsc}" />
    <meta name="keywords" content="${keywordsAttr}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${canonicalEsc}" />
    <link rel="alternate" hreflang="en-IN" href="${canonicalEsc}" />
    <link rel="alternate" hreflang="x-default" href="${canonicalEsc}" />
    <meta property="og:type" content="${escapeHtml(meta.ogType)}" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:url" content="${canonicalEsc}" />
    <meta property="og:title" content="${titleEsc}" />
    <meta property="og:description" content="${descEsc}" />
    <meta property="og:image" content="${imageEsc}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${titleEsc}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@leadnivassh" />
    <meta name="twitter:creator" content="@leadnivassh" />
    <meta name="twitter:url" content="${canonicalEsc}" />
    <meta name="twitter:title" content="${titleEsc}" />
    <meta name="twitter:description" content="${descEsc}" />
    <meta name="twitter:image" content="${imageEsc}" />
    <script type="application/ld+json">${JSON.stringify(structuredData)}</script>
  </head>
  <body>
    <header>
      <nav aria-label="Primary">
        <a href="${SITE_URL}/">Home</a> |
        <a href="${SITE_URL}/pricing">Pricing</a> |
        <a href="${SITE_URL}/contact">Contact</a> |
        <a href="${SITE_URL}/login">Login</a> |
        <a href="${SITE_URL}/register">Start 14-Day Free Trial</a> |
        <a href="${SITE_URL}/privacy">Privacy Policy</a> |
        <a href="${SITE_URL}/terms">Terms of Service</a> |
        <a href="${SITE_URL}/refund">Refund Policy</a> |
        <a href="${SITE_URL}/disclaimer">Disclaimer</a> |
        <a href="${SITE_URL}/cookies">Cookie Policy</a>
      </nav>
    </header>
    <main>
      <h1>${titleEsc}</h1>
      <p>${descEsc}</p>
      <p><a href="${canonicalEsc}">${canonicalEsc}</a></p>
    </main>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
}
