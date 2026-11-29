import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import {
  User as UserIcon,
  Mail,
  Lock,
  Building,
  MapPin,
  AlertCircle,
  Phone,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { ApiError } from '../../lib/api/errors';
import { apiClient } from '../../lib/api/client';
import { normalizeToE164 } from '../../lib/phone';
import { SEO } from '../../components/common/SEO';
import { BrandLogoBox } from '../../components/ui/BrandLogo';
import {
  fetchAuthProviders,
  requestGoogleAccessToken,
  type AuthProvidersConfig,
} from '../../lib/googleAuth';
import { buildPaymentRedirectPath, readCheckoutIntent } from '../../lib/checkoutIntent';
import clsx from 'clsx';

function resolveSafeRedirect(rawTarget: string | null | undefined): string {
  if (rawTarget && rawTarget.startsWith('/') && !rawTarget.startsWith('//')) {
    if (rawTarget !== '/login' && rawTarget !== '/register') {
      return rawTarget;
    }
  }
  const pendingIntent = readCheckoutIntent();
  if (pendingIntent) {
    return buildPaymentRedirectPath(pendingIntent.planCode, pendingIntent.mode);
  }
  return '/app';
}

export const RegisterPage: React.FC = () => {
  const { register, googleLogin, verifyEmailOtp, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const redirectTo = resolveSafeRedirect(searchParams.get('redirect'));
  const isPaymentRedirect = redirectTo.includes('section=subscription') || redirectTo.includes('pay=');
  const loginSuffix = redirectTo !== '/app' ? `?redirect=${encodeURIComponent(redirectTo)}` : '';

  // Automatically redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, redirectTo]);

  const [providers, setProviders] = useState<AuthProvidersConfig>({
    googleEnabled: Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
    googleClientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim() || null,
    emailOtpEnabled: true,
    smtpConfigured: false,
    passwordEnabled: true,
  });

  useEffect(() => {
    fetchAuthProviders().then(setProviders);
  }, []);

  const initialTab = searchParams.get('tab');
  const initialEmail = searchParams.get('email') || '';

  // Registration Mode: 'google' | 'otp' | 'direct'
  const [activeTab, setActiveTab] = useState<'google' | 'otp' | 'direct'>(
    initialTab === 'otp' ? 'otp' : initialTab === 'direct' ? 'direct' : 'google'
  );

  // Google OAuth Flow State
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleStep, setGoogleStep] = useState<1 | 2>(1);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [googleAgency, setGoogleAgency] = useState('');
  const [googleCity, setGoogleCity] = useState('Panipat');
  const [googleTermsAccepted, setGoogleTermsAccepted] = useState(true);

  // Email OTP Registration Flow State (1: send email, 2: verify 6-digit code, 3: complete details)
  const [otpStep, setOtpStep] = useState<1 | 2 | 3>(1);
  const [otpEmail, setOtpEmail] = useState(initialEmail);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerificationToken, setOtpVerificationToken] = useState('');
  const [otpDevHint, setOtpDevHint] = useState<string | null>(null);
  const [otpName, setOtpName] = useState('');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpAgency, setOtpAgency] = useState('');
  const [otpCity, setOtpCity] = useState('Panipat');
  const [otpPassword, setOtpPassword] = useState('');
  const [otpTermsAccepted, setOtpTermsAccepted] = useState(true);
  const [isOtpLoading, setIsOtpLoading] = useState(false);

  // Common Form Data for Direct Manual Registration
  const [formData, setFormData] = useState({
    name: '',
    email: initialEmail,
    password: '',
    confirmPassword: '',
    phone: '',
    agencyName: '',
    city: 'Panipat',
    termsAccepted: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const googleClientId = providers.googleClientId;

  // Validate Indian Phone Number
  const validatePhone = (phoneStr: string): string | null => {
    const digits = phoneStr.replace(/\D/g, '');
    if (!digits) return 'Mobile number is required for broker verification.';
    if (digits.length === 10) {
      if (!/^[6-9]\d{9}$/.test(digits)) {
        return 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).';
      }
      return null;
    }
    if (digits.length === 12 && digits.startsWith('91')) {
      const actual = digits.slice(2);
      if (!/^[6-9]\d{9}$/.test(actual)) {
        return 'Please enter a valid 10-digit Indian mobile number.';
      }
      return null;
    }
    return 'Please enter a valid 10-digit mobile number.';
  };

  // Real Google OAuth Start
  const handleGoogleStart = async () => {
    setErrorMsg(null);
    setFieldErrors({});
    if (!googleClientId) {
      setErrorMsg('Google OAuth Client ID is not configured yet. Please register with Email OTP or Create Manually.');
      return;
    }

    setIsGoogleLoading(true);
    try {
      const token = await requestGoogleAccessToken(googleClientId);
      setGoogleAccessToken(token);

      const res = await googleLogin({ accessToken: token });
      if (!res?.requiresPhone) {
        // Existing account with this Google email logged straight in!
        navigate(redirectTo, { replace: true });
        return;
      }

      setGoogleEmail(res.user?.email || '');
      setGoogleName(res.user?.name || '');
      setGoogleStep(2);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google authentication failed.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    if (!googleTermsAccepted) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    const phoneErr = validatePhone(googlePhone);
    if (phoneErr) {
      setFieldErrors({ googlePhone: phoneErr });
      return;
    }

    if (!googleAccessToken) {
      setErrorMsg('Google session expired. Please authorize with Google again.');
      setGoogleStep(1);
      return;
    }

    setIsGoogleLoading(true);
    try {
      const formattedPhone = normalizeToE164(googlePhone);
      await googleLogin({
        accessToken: googleAccessToken,
        name: googleName.trim() || 'Verified Broker',
        phone: formattedPhone,
        agencyName: googleAgency.trim() || (googleName ? `${googleName} Realty` : 'Prime Realty'),
        city: googleCity.trim() || 'Panipat',
        consent: { termsAccepted: true, privacyVersion: '1.0' },
      });

      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not complete Google registration.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Email OTP Registration Handlers
  const handleSendRegisterOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setOtpDevHint(null);

    const cleanEmail = otpEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid work email address.');
      return;
    }

    setIsOtpLoading(true);
    try {
      const res = (await apiClient.post('/auth/send-otp', {
        email: cleanEmail,
        purpose: 'register',
      })) as any;
      setOtpEmail(cleanEmail);
      if (res?.devOtp) setOtpDevHint(String(res.devOtp));
      setOtpStep(2);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not send OTP verification code.');
    } finally {
      setIsOtpLoading(false);
    }
  };

  const handleVerifyRegisterOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanCode = otpCode.trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setIsOtpLoading(true);
    try {
      const res = await verifyEmailOtp({
        email: otpEmail.trim().toLowerCase(),
        otp: cleanCode,
        purpose: 'register',
      });

      if (!res.requiresOnboarding) {
        navigate(redirectTo, { replace: true });
        return;
      }

      setOtpVerificationToken(res.verificationToken || '');
      setOtpStep(3);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid or expired verification code.');
    } finally {
      setIsOtpLoading(false);
    }
  };

  const handleCompleteOtpRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    if (!otpName.trim() || otpName.trim().length < 2) {
      setFieldErrors({ otpName: 'Please enter your full name.' });
      return;
    }

    const phoneErr = validatePhone(otpPhone);
    if (phoneErr) {
      setFieldErrors({ otpPhone: phoneErr });
      return;
    }

    if (otpPassword && otpPassword.length < 8) {
      setFieldErrors({ otpPassword: 'Optional password must be at least 8 characters.' });
      return;
    }

    if (!otpTermsAccepted) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setIsOtpLoading(true);
    try {
      await verifyEmailOtp({
        email: otpEmail.trim().toLowerCase(),
        verificationToken: otpVerificationToken,
        purpose: 'register',
        name: otpName.trim(),
        phone: normalizeToE164(otpPhone),
        agencyName: otpAgency.trim() || `${otpName.trim()} Realty`,
        city: otpCity.trim() || 'Panipat',
        password: otpPassword || undefined,
        consent: { termsAccepted: true, privacyVersion: '1.0' },
      });
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not complete Email OTP registration.');
    } finally {
      setIsOtpLoading(false);
    }
  };

  // Direct Manual Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const emailToUse = formData.email;

    if (!formData.termsAccepted) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy to create your account.');
      return;
    }

    const phoneErr = validatePhone(formData.phone);
    if (phoneErr) {
      setFieldErrors((prev) => ({ ...prev, phone: phoneErr }));
      return;
    }

    if (formData.password.length < 8) {
      setFieldErrors((prev) => ({ ...prev, password: 'Password must be at least 8 characters long.' }));
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setFieldErrors((prev) => ({ ...prev, confirmPassword: 'Passwords do not match.' }));
      return;
    }

    setLoading(true);
    try {
      const normalizedPhone = normalizeToE164(formData.phone);

      await register({
        name: formData.name,
        email: emailToUse,
        password: formData.password,
        phone: normalizedPhone,
        agencyName: formData.agencyName || 'Direct Broker Agency',
        city: formData.city || 'Panipat',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setErrorMsg('An account with this email address already exists. Sign in via Password, Google, or Email OTP.');
        } else if (err.status === 429) {
          setErrorMsg(err.message || 'Too many attempts. Please try again in a few moments.');
        } else if (err.fields) {
          const mapped: Record<string, string> = {};
          Object.entries(err.fields).forEach(([k, v]) => {
            mapped[k] = Array.isArray(v) ? v[0] : String(v);
          });
          setFieldErrors(mapped);
        } else {
          setErrorMsg(err.message || 'Registration failed. Please check your details and try again.');
        }
      } else {
        setErrorMsg('Network error. Please check your internet connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/20 text-slate-900 flex flex-col justify-center items-center px-4 py-8">
      <SEO
        title="Start Your 14-Day Free Broker Trial"
        description="Create your LeadNivash broker account for AI WhatsApp listing extraction, instant buyer matching, and branded flyers."
        canonicalPath="/register"
      />
      <div className="w-full max-w-lg">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <Link to="/" className="flex items-center gap-2.5 mb-3.5">
            <BrandLogoBox className="w-10 h-10 rounded-xl border border-slate-200/90 p-1.5 shadow-sm" />
            <span className="text-2xl font-black tracking-tight text-slate-900 font-heading">
              Lead<span className="text-emerald-700">Nivash</span>
            </span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-heading">
            Create Your Broker Account
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Free 14-day trial • Full access to inventory, matching engine &amp; WhatsApp flyer generator
          </p>
        </div>

        {/* Subscription Payment Redirect Notice */}
        {isPaymentRedirect && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-500/30 text-emerald-900 text-xs font-medium flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              <strong>Subscription Checkout:</strong> Create your free broker account below to continue straight to Cashfree payment &amp; activate your plan.
            </span>
          </div>
        )}

        {/* 3-Method Tab Selection */}
        <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-full border border-slate-200/80 mb-4 max-w-md mx-auto gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('google');
              setErrorMsg(null);
            }}
            className={clsx(
              'py-1.5 px-2 sm:px-3 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1.5 whitespace-nowrap',
              activeTab === 'google'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            )}
          >
            <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('otp');
              setErrorMsg(null);
            }}
            className={clsx(
              'py-1.5 px-2 sm:px-3 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer text-center flex items-center justify-center gap-1 whitespace-nowrap',
              activeTab === 'otp'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            )}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>Email OTP</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('direct');
              setErrorMsg(null);
            }}
            className={clsx(
              'py-1.5 px-2 sm:px-3 rounded-full text-[11px] sm:text-xs font-bold transition cursor-pointer text-center whitespace-nowrap',
              activeTab === 'direct'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            )}
          >
            Password
          </button>
        </div>

        {/* Main Card */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/50">
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-800 text-xs font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ======================================================== */}
          {/* OPTION 1: SIGN UP USING REAL GOOGLE AUTHORIZATION        */}
          {/* ======================================================== */}
          {activeTab === 'google' && (
            <div>
              {googleStep === 1 && (
                <div className="space-y-4 text-center py-2">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto shadow-xs">
                    <svg className="w-7 h-7" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Sign Up or Sign In with Google</h2>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      Connect your Google account in one click. Existing accounts open immediately; new brokers verify mobile number next.
                    </p>
                  </div>

                  {!googleClientId ? (
                    <div className="space-y-3 pt-1">
                      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-left text-xs text-amber-900 space-y-1.5">
                        <span className="font-bold flex items-center gap-1.5 text-amber-800">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          Google Client ID Required
                        </span>
                        <p className="text-[11px] text-amber-800/90 leading-relaxed">
                          Add <code className="font-mono">GOOGLE_CLIENT_ID</code> in backend environment variables (or <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> on Vercel) to activate Google Sign-Up.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveTab('otp')}
                          className="py-2.5 px-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Use Email OTP</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('direct')}
                          className="py-2.5 px-3 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Use Password</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 space-y-2.5">
                      <button
                        type="button"
                        onClick={handleGoogleStart}
                        disabled={isGoogleLoading}
                        className="w-full py-3 px-4 rounded-full bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-2.5 shadow-sm hover:shadow transition cursor-pointer disabled:opacity-60"
                      >
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                        </svg>
                        <span>{isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
                      </button>
                      <p className="text-[11px] text-slate-400">
                        Opens official Google Account verification popup
                      </p>
                    </div>
                  )}
                </div>
              )}

              {googleStep === 2 && (
                <form onSubmit={handleGoogleComplete} className="space-y-3.5">
                  <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-800">
                    <p className="font-bold">Google account linked ({googleEmail})</p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">
                      Please enter your mandatory WhatsApp mobile number to complete your broker registration.
                    </p>
                  </div>

                  <Input
                    label="Broker Full Name *"
                    required
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    leftIcon={<UserIcon className="w-4 h-4 text-slate-400" />}
                  />

                  <Input
                    label="Mandatory Mobile Number (+91) *"
                    type="tel"
                    required
                    maxLength={10}
                    value={googlePhone}
                    onChange={(e) => setGooglePhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    error={fieldErrors['googlePhone']}
                    leftIcon={<Phone className="w-4 h-4 text-slate-400" />}
                  />
                  <p className="text-[11px] text-slate-500">10-digit Indian WhatsApp mobile number for client inquiry routing</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Agency / Firm Name"
                      value={googleAgency}
                      onChange={(e) => setGoogleAgency(e.target.value)}
                      placeholder="e.g. Sharma Real Estate"
                      leftIcon={<Building className="w-4 h-4 text-slate-400" />}
                    />
                    <Input
                      label="City / Hub"
                      value={googleCity}
                      onChange={(e) => setGoogleCity(e.target.value)}
                      placeholder="Panipat"
                      leftIcon={<MapPin className="w-4 h-4 text-slate-400" />}
                    />
                  </div>

                  <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600">
                    <input
                      type="checkbox"
                      id="terms-google"
                      checked={googleTermsAccepted}
                      onChange={(e) => setGoogleTermsAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <label htmlFor="terms-google">
                      I agree to the{' '}
                      <Link to="/terms" className="text-emerald-700 underline font-semibold">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link to="/privacy" className="text-emerald-700 underline font-semibold">
                        Privacy Policy
                      </Link>
                      , and confirm that I am 18 years of age or older.
                    </label>
                  </div>

                  <Button
                    type="submit"
                    isLoading={isGoogleLoading}
                    className="w-full font-bold justify-center"
                  >
                    <span>Complete Registration &amp; Enter Workspace</span>
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* OPTION 2: SIGN UP USING EMAIL OTP VERIFICATION           */}
          {/* ======================================================== */}
          {activeTab === 'otp' && (
            <div>
              {!providers.emailOtpEnabled && otpStep === 1 && (
                <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Email OTP mail delivery is not connected on the server yet. Register instantly with{' '}
                      <strong>Google</strong> or <strong>Password</strong>.
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    {googleClientId && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('google')}
                        className="px-3 py-1.5 rounded-full bg-white border border-amber-300 text-slate-900 font-bold text-[11px] hover:bg-amber-100/60 transition cursor-pointer"
                      >
                        Use Google
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('direct')}
                      className="px-3 py-1.5 rounded-full bg-emerald-700 text-white font-bold text-[11px] hover:bg-emerald-800 transition cursor-pointer"
                    >
                      Use Password
                    </button>
                  </div>
                </div>
              )}

              {otpStep === 1 && (
                <form onSubmit={handleSendRegisterOtp} className="space-y-4">
                  <div className="text-center space-y-1 pb-1">
                    <h2 className="text-sm font-bold text-slate-900">Sign Up via Email OTP</h2>
                    <p className="text-xs text-slate-500">
                      Verify your work email with a 6-digit OTP first, then add your mobile &amp; agency profile.
                    </p>
                  </div>

                  <Input
                    label="Your Work Email *"
                    type="email"
                    required
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    placeholder="e.g. sharma.broker@gmail.com"
                    leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
                  />

                  <Button
                    type="submit"
                    isLoading={isOtpLoading}
                    className="w-full font-bold justify-center min-h-[44px]"
                  >
                    <KeyRound className="w-4 h-4 mr-1.5" />
                    <span>Send 6-Digit Verification Code</span>
                  </Button>
                </form>
              )}

              {otpStep === 2 && (
                <form onSubmit={handleVerifyRegisterOtpCode} className="space-y-4">
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
                    <span className="truncate">
                      OTP sent to: <strong>{otpEmail}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep(1);
                        setOtpCode('');
                        setOtpDevHint(null);
                      }}
                      className="text-emerald-700 underline font-bold text-[11px] cursor-pointer shrink-0"
                    >
                      Change
                    </button>
                  </div>

                  {otpDevHint && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-center justify-between">
                      <span>Dev Preview OTP:</span>
                      <code className="font-mono font-bold text-sm tracking-widest">{otpDevHint}</code>
                    </div>
                  )}

                  <Input
                    label="Enter 6-Digit Email Code *"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    leftIcon={<KeyRound className="w-4 h-4 text-slate-400" />}
                    className="tracking-widest font-mono text-center text-lg"
                  />

                  <div className="flex justify-between items-center text-xs">
                    <button
                      type="button"
                      disabled={isOtpLoading}
                      onClick={handleSendRegisterOtp}
                      className="text-emerald-700 font-bold hover:underline cursor-pointer"
                    >
                      Resend OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtpStep(1)}
                      className="text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Back
                    </button>
                  </div>

                  <Button
                    type="submit"
                    isLoading={isOtpLoading}
                    className="w-full font-bold justify-center min-h-[44px]"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    <span>Verify Email Code</span>
                  </Button>
                </form>
              )}

              {otpStep === 3 && (
                <form onSubmit={handleCompleteOtpRegister} className="space-y-3.5">
                  <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Verified email: <strong>{otpEmail}</strong>. Finish your broker profile below.
                    </span>
                  </div>

                  <Input
                    label="Full Name *"
                    required
                    value={otpName}
                    onChange={(e) => setOtpName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    error={fieldErrors['otpName']}
                    leftIcon={<UserIcon className="w-4 h-4 text-slate-400" />}
                  />

                  <Input
                    label="Mandatory Mobile Number (+91) *"
                    type="tel"
                    required
                    maxLength={10}
                    value={otpPhone}
                    onChange={(e) => setOtpPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    error={fieldErrors['otpPhone']}
                    leftIcon={<Phone className="w-4 h-4 text-slate-400" />}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Agency / Firm Name"
                      value={otpAgency}
                      onChange={(e) => setOtpAgency(e.target.value)}
                      placeholder="e.g. Sharma Properties"
                      leftIcon={<Building className="w-4 h-4 text-slate-400" />}
                    />
                    <Input
                      label="City"
                      value={otpCity}
                      onChange={(e) => setOtpCity(e.target.value)}
                      placeholder="Panipat"
                      leftIcon={<MapPin className="w-4 h-4 text-slate-400" />}
                    />
                  </div>

                  <Input
                    label="Set Password (Optional — enables Password login too)"
                    type={showPassword ? 'text' : 'password'}
                    value={otpPassword}
                    onChange={(e) => setOtpPassword(e.target.value)}
                    placeholder="Optional: min 8 characters"
                    error={fieldErrors['otpPassword']}
                    leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                  />

                  <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600">
                    <input
                      type="checkbox"
                      id="terms-otp"
                      checked={otpTermsAccepted}
                      onChange={(e) => setOtpTermsAccepted(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <label htmlFor="terms-otp">
                      I agree to the{' '}
                      <Link to="/terms" className="text-emerald-700 underline font-semibold">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link to="/privacy" className="text-emerald-700 underline font-semibold">
                        Privacy Policy
                      </Link>
                      , and confirm that I am 18 years of age or older.
                    </label>
                  </div>

                  <Button
                    type="submit"
                    isLoading={isOtpLoading}
                    className="w-full font-bold justify-center min-h-[44px]"
                  >
                    <span>Create Account &amp; Enter Workspace</span>
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* OPTION 3: CREATE ACCOUNT (DIRECT REGISTRATION FORM)      */}
          {/* ======================================================== */}
          {activeTab === 'direct' && (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <Input
                label="Full Name *"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Rajesh Sharma"
                error={fieldErrors['name']}
                leftIcon={<UserIcon className="w-4 h-4 text-slate-400" />}
              />

              <Input
                label="Work Email *"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="broker@sharmarealestate.com"
                error={fieldErrors['email']}
                leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
              />

              {/* Mandatory Phone Input */}
              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Mobile Number * <span className="text-emerald-700 font-semibold">(Mandatory)</span>
                </label>
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-slate-600 font-bold text-xs pointer-events-none">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>+91</span>
                    <span className="text-slate-300">|</span>
                  </div>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value.replace(/[^\d\s]/g, '') })
                    }
                    placeholder="98765 43210"
                    className={clsx(
                      'w-full bg-slate-50 border rounded-2xl py-2.5 pl-20 pr-4 text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 transition',
                      fieldErrors['phone'] ? 'border-rose-400' : 'border-slate-200'
                    )}
                  />
                </div>
                {fieldErrors['phone'] && (
                  <p className="text-xs text-rose-600 font-semibold mt-0.5">{fieldErrors['phone']}</p>
                )}
                <p className="text-[10px] text-slate-500">
                  Required for secure broker account verification and client masking.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Agency / Business Name"
                  value={formData.agencyName}
                  onChange={(e) => setFormData({ ...formData, agencyName: e.target.value })}
                  placeholder="e.g. Sharma Properties"
                  leftIcon={<Building className="w-4 h-4 text-slate-400" />}
                />

                <Input
                  label="City"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g. Panipat, Gurugram"
                  leftIcon={<MapPin className="w-4 h-4 text-slate-400" />}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Password *"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="At least 8 characters"
                  error={fieldErrors['password']}
                  leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />

                <Input
                  label="Confirm Password *"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="Re-type password"
                  error={fieldErrors['confirmPassword']}
                  leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </div>

              <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-600">
                <input
                  type="checkbox"
                  id="terms-direct"
                  checked={formData.termsAccepted}
                  onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="terms-direct">
                  I agree to the{' '}
                  <Link to="/terms" className="text-emerald-700 underline font-semibold">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-emerald-700 underline font-semibold">
                    Privacy Policy
                  </Link>
                  , and confirm that I am 18 years of age or older.
                </label>
              </div>

              <Button
                type="submit"
                isLoading={loading}
                className="w-full font-bold justify-center min-h-[44px]"
              >
                <span>Create Broker Account</span>
              </Button>
            </form>
          )}

          {/* Bottom Login Link */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              Already registered with LeadNivash?{' '}
              <Link to={`/login${loginSuffix}`} className="font-bold text-emerald-700 hover:underline">
                Sign In to Workspace
              </Link>
            </p>
          </div>
        </div>

        {/* Security guarantee */}
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Encrypted Owner Vault • 100% Client Contact Privacy</span>
        </div>
      </div>
    </main>
  );
};
