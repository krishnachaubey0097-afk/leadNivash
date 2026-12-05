interface EnvConfig {
  VITE_API_BASE_URL: string;
  VITE_APP_NAME: string;
  VITE_SUPPORT_EMAIL: string;
  VITE_SITE_URL?: string;
  VITE_GOOGLE_CLIENT_ID: string;
  VITE_GA_MEASUREMENT_ID: string;
  VITE_ENABLE_VOICE: boolean;
  VITE_ENABLE_STAMP_DUTY: boolean;
  VITE_ENABLE_GOALS: boolean;
}

const rawEnv = (import.meta.env ?? {}) as Record<string, string | undefined>;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const supportEmail = rawEnv.VITE_SUPPORT_EMAIL || 'contact@leadnivash.com';
if (!EMAIL_REGEX.test(supportEmail)) {
  console.error('❌ Invalid environment variable: VITE_SUPPORT_EMAIL');
  throw new Error('Invalid environment variables. Please check your .env configuration.');
}

export const env: EnvConfig = {
  VITE_API_BASE_URL: rawEnv.VITE_API_BASE_URL || '/api/v1',
  VITE_APP_NAME: rawEnv.VITE_APP_NAME || 'LeadNivash',
  VITE_SUPPORT_EMAIL: supportEmail,
  VITE_SITE_URL: rawEnv.VITE_SITE_URL || undefined,
  VITE_GOOGLE_CLIENT_ID: rawEnv.VITE_GOOGLE_CLIENT_ID ?? '',
  VITE_GA_MEASUREMENT_ID: rawEnv.VITE_GA_MEASUREMENT_ID ?? '',
  VITE_ENABLE_VOICE: rawEnv.VITE_ENABLE_VOICE === 'true',
  VITE_ENABLE_STAMP_DUTY: rawEnv.VITE_ENABLE_STAMP_DUTY === 'true',
  VITE_ENABLE_GOALS: rawEnv.VITE_ENABLE_GOALS === 'true',
};
