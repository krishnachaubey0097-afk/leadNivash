import { env } from './env';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: any[]) => void;
  }
}

let gaInitializedId: string | null = null;

function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('leadnivash_cookie_consent') !== 'essential';
  } catch {
    return true;
  }
}

export function initGoogleAnalytics(): void {
  if (typeof window === 'undefined') return;
  const measurementId = (env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (!measurementId || gaInitializedId === measurementId || !hasAnalyticsConsent()) return;

  gaInitializedId = measurementId;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: any[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });

  if (
    !document.querySelector(`script[data-ga-id="${measurementId}"]`) &&
    !document.querySelector(`script[src*="${encodeURIComponent(measurementId)}"]`)
  ) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.dataset.gaId = measurementId;
    document.head.appendChild(script);
  }
}

export function trackPageView(path: string): void {
  if (typeof window === 'undefined') return;
  const measurementId = (env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (!measurementId || !hasAnalyticsConsent()) return;

  initGoogleAnalytics();
  if (typeof window.gtag === 'function') {
    window.gtag('config', measurementId, {
      page_path: path,
      page_title: document.title,
    });
  }
}
