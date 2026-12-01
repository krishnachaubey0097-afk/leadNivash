import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth, RequireAdmin } from './features/auth/Guards';
import { AppShell } from './components/layout/AppShell';

const lazyNamed = <T extends Record<string, any>>(
  loader: () => Promise<T>,
  exportName: keyof T
) =>
  lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] as React.ComponentType<any> };
  });

// Primary landing page loads immediately; secondary/auth/workspace bundles split cleanly on demand
const LandingPage = lazyNamed(() => import('./features/landing/LandingPage'), 'LandingPage');
const PricingPage = lazyNamed(() => import('./features/landing/LegalPages'), 'PricingPage');
const PrivacyPage = lazyNamed(() => import('./features/landing/LegalPages'), 'PrivacyPage');
const TermsPage = lazyNamed(() => import('./features/landing/LegalPages'), 'TermsPage');
const RefundPolicyPage = lazyNamed(() => import('./features/landing/LegalPages'), 'RefundPolicyPage');
const DisclaimerPage = lazyNamed(() => import('./features/landing/LegalPages'), 'DisclaimerPage');
const CookiePolicyPage = lazyNamed(() => import('./features/landing/LegalPages'), 'CookiePolicyPage');
const ContactPage = lazyNamed(() => import('./features/landing/LegalPages'), 'ContactPage');

const LoginPage = lazyNamed(() => import('./features/auth/LoginPage'), 'LoginPage');
const RegisterPage = lazyNamed(() => import('./features/auth/RegisterPage'), 'RegisterPage');
const ForgotPasswordPage = lazyNamed(() => import('./features/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const ResetPasswordPage = lazyNamed(() => import('./features/auth/ResetPasswordPage'), 'ResetPasswordPage');

const DashboardPage = lazyNamed(() => import('./features/dashboard/DashboardPage'), 'DashboardPage');
const PropertiesListPage = lazyNamed(() => import('./features/properties/PropertiesPages'), 'PropertiesListPage');
const PropertyNewPage = lazyNamed(() => import('./features/properties/PropertiesPages'), 'PropertyNewPage');
const PropertyDetailPage = lazyNamed(() => import('./features/properties/PropertiesPages'), 'PropertyDetailPage');
const PropertyEditPage = lazyNamed(() => import('./features/properties/PropertiesPages'), 'PropertyEditPage');
const PropertySharePage = lazyNamed(() => import('./features/properties/PropertiesPages'), 'PropertySharePage');

const BuyersListPage = lazyNamed(() => import('./features/buyers/BuyersPages'), 'BuyersListPage');
const BuyerNewPage = lazyNamed(() => import('./features/buyers/BuyersPages'), 'BuyerNewPage');
const BuyerDetailPage = lazyNamed(() => import('./features/buyers/BuyersPages'), 'BuyerDetailPage');
const BuyerEditPage = lazyNamed(() => import('./features/buyers/BuyersPages'), 'BuyerEditPage');

const PastePage = lazyNamed(() => import('./features/paste/PastePage'), 'PastePage');
const ToolsPage = lazyNamed(() => import('./features/tools/ToolsPage'), 'ToolsPage');
const SettingsPage = lazyNamed(() => import('./features/settings/SettingsPages'), 'SettingsPage');
const AdminPage = lazyNamed(() => import('./features/admin/AdminPage'), 'AdminPage');
const PublicFlyerPage = lazyNamed(() => import('./features/flyer/PublicFlyerPage'), 'PublicFlyerPage');
const PublicLeadFormPage = lazyNamed(() => import('./features/leadForm/PublicLeadFormPage'), 'PublicLeadFormPage');
const NotFoundPage = lazyNamed(() => import('./components/layout/NotFoundPage'), 'NotFoundPage');

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-cream text-ink-700 text-xs font-semibold">
    <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-line shadow-2xs">
      <span className="w-2.5 h-2.5 rounded-full bg-brand-600 animate-pulse" />
      <span>Loading...</span>
    </div>
  </div>
);

export const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Marketing & Legal Pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/refund" element={<RefundPolicyPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="/cookies" element={<CookiePolicyPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/flyer/:id" element={<PublicFlyerPage />} />
        <Route path="/form/:brokerId" element={<PublicLeadFormPage />} />

      {/* Public Auth Pages */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected App Routes (Wrapped in RequireAuth + AppShell) */}
      <Route
        path="/app"
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="track-record" element={<DashboardPage />} />
        <Route path="properties" element={<PropertiesListPage />} />
        <Route path="properties/new" element={<PropertyNewPage />} />
        <Route path="properties/:id" element={<PropertyDetailPage />} />
        <Route path="properties/:id/edit" element={<PropertyEditPage />} />
        <Route path="properties/:id/share" element={<PropertySharePage />} />
        <Route path="paste" element={<PastePage />} />
        <Route path="buyers" element={<BuyersListPage />} />
        <Route path="buyers/new" element={<BuyerNewPage />} />
        <Route path="buyers/:id" element={<BuyerDetailPage />} />
        <Route path="buyers/:id/edit" element={<BuyerEditPage />} />
        <Route path="tools" element={<ToolsPage />} />
        <Route path="tools/:toolId" element={<ToolsPage />} />
        <Route path="inquiries" element={<Navigate to="/app/buyers?tab=inquiries" replace />} />
        <Route path="settings" element={<SettingsPage />} />

        {/* Admin Route (Guarded by RequireAdmin) */}
        <Route
          path="admin"
          element={
            <RequireAdmin>
              <AdminPage />
            </RequireAdmin>
          }
        />
      </Route>

        {/* 404 Catch-All */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};
