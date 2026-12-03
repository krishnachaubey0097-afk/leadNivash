import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { SEO } from '../../components/common/SEO';
import { BrandLogoBox } from '../../components/ui/BrandLogo';
import { ForgotPasswordOtpFlow } from './ForgotPasswordOtpFlow';

export const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/20 text-slate-900 flex flex-col justify-center items-center px-4 py-8">
      <SEO
        noindex
        title="Reset Password via OTP"
        description="Reset your leadNivash broker workspace password securely using 6-digit Email OTP verification."
        canonicalPath="/forgot-password"
      />
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-center">
          <Link to="/" className="flex items-center gap-2.5 mb-3.5">
            <BrandLogoBox className="w-10 h-10 rounded-xl border border-slate-200/90 p-1.5 shadow-sm" />
            <span className="text-2xl font-black tracking-tight text-slate-900 font-heading">
              Lead<span className="text-emerald-700">Nivash</span>
            </span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-heading">
            Reset Your Password
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Verify your registered work email with a 6-digit OTP code to set a new password
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50">
          <div className="mb-4">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </Link>
          </div>

          <ForgotPasswordOtpFlow
            onBackToLogin={() => navigate('/login')}
            backLabel="Sign In to Workspace"
          />
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Tenant-Isolated Owner Vault • OTP Verified Password Reset</span>
        </div>
      </div>
    </main>
  );
};
