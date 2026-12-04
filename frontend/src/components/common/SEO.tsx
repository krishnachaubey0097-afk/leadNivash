import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { BRAND_NAME, SOCIAL_LINKS } from '../../config/constants';
import { env } from '../../lib/env';

export const SITE_NAME = BRAND_NAME;
export const SITE_URL = (env.VITE_SITE_URL || 'https://leadnivash.com').replace(/\/+$/, '');
export const DEFAULT_TITLE = `${SITE_NAME} | Real Estate CRM & Broker Management Software`;
export const DEFAULT_DESCRIPTION =
  'LeadNivash (Lead Nivash / Lead Nivesh) is India’s Real Estate CRM, Lead Management Software, and Property Dealer Business Management Software—parse WhatsApp enquiries, match buyers automatically, share masked flyers, and calculate Pan-India stamp duty.';
export const DEFAULT_KEYWORDS =
  'LeadNivash, Lead Nivash, Lead Nivesh, LeadNivesh, Real Estate CRM, Lead Management Software, Real Estate Broker Software, Property Dealer Software, Real Estate Business Management Software, Broker Management Software, WhatsApp property parser, buyer property matching, Pan-India stamp duty calculator, Gaj Bigha Marla converter, masked property flyer';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export interface SEOProps {
  title?: string;
  exactTitle?: boolean;
  description?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'product';
  keywords?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function buildFullTitle(title?: string, exactTitle?: boolean): string {
  if (!title) return DEFAULT_TITLE;
  if (exactTitle || title.includes(SITE_NAME)) return title;
  return `${title} | ${SITE_NAME}`;
}

function buildCanonicalUrl(canonicalPath?: string): string {
  if (!canonicalPath || canonicalPath === '/') return `${SITE_URL}/`;
  const normalized = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
  return `${SITE_URL}${normalized}`;
}

export const SEO: React.FC<SEOProps> = ({
  title,
  exactTitle = false,
  description = DEFAULT_DESCRIPTION,
  canonicalPath = '/',
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  keywords = DEFAULT_KEYWORDS,
  noindex = false,
  jsonLd,
}) => {
  const fullTitle = buildFullTitle(title, exactTitle);
  const canonicalUrl = buildCanonicalUrl(canonicalPath);
  const robotsContent = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const schemas = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];

  useEffect(() => {
    // Clear static HTML fallback tags once React 19 + react-helmet-async takes over <head>
    const staticTags = document.head.querySelectorAll('[data-static-seo="true"]');
    staticTags.forEach((node) => node.remove());
  }, []);

  return (
    <Helmet>
      <html lang="en-IN" />
      <title>{fullTitle}</title>
      <meta name="application-name" content={SITE_NAME} />
      <meta name="author" content={SITE_NAME} />
      <meta name="language" content="en-IN" />
      <meta name="geo.region" content="IN" />
      <meta name="geo.placename" content="India" />
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content={robotsContent} />
      <link rel="canonical" href={canonicalUrl} />
      <link rel="alternate" hrefLang="en-IN" href={canonicalUrl} />
      <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={fullTitle} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content={SOCIAL_LINKS.xHandle} />
      <meta name="twitter:creator" content={SOCIAL_LINKS.xHandle} />
      <meta name="twitter:url" content={canonicalUrl} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Structured Data (JSON-LD) */}
      {schemas.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};
