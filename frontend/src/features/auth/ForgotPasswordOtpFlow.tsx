import React, { useState } from 'react';
import { apiClient } from '../../lib/api/client';
import { ApiError } from '../../lib/api/errors';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Mail, Lock, KeyRound, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';

interface ForgotPasswordOtpFlowProps {
  initialEmail?: string;
  onEmailChange?: (email: string) => void;
  onBackToLogin: () => void;
  backLabel?: string;
}

export const ForgotPasswordOtpFlow: React.FC<ForgotPasswordOtpFlowProps> = ({
  initialEmail = '',
  onEmailChange,
  onBackToLogin,
  backLabel = 'Back to Password Sign In',
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [step, setStep] = useState<'email' | 'verify' | 'done'>('email');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const updateEmail = (val: string) => {
    setEmail(val);
    onEmailChange?.(val);
  };

  const handleSendOtp = async (e?: React.FormEvent, isResend = false) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    const targetEmail = (email || initialEmail).trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setErrorMsg('Please enter a valid registered work email address.');
      return;
    }

    if (isResend) setResending(true);
    else setLoading(true);

    try {
      await apiClient.post('/auth/forgot-password', { email: targetEmail });
      setEmail(targetEmail);
      setStep('verify');
    } catch (err: any) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message || 'Could not send reset code right now.');
      } else {
        setErrorMsg('Network error. Please check your connection and try again.');
      }
    } finally {
      setLoading(false);
      setResending(false);
    }
  };

  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMsg('Please enter the 6-digit verification code sent to your email.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please enter the exact same password.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/reset-password', {
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
        newPassword,
      });
      setStep('done');
    } catch (err: any) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message || 'Invalid or expired OTP code. Please try again.');
      } else {
        setErrorMsg('Network error. Please check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (step === 'done') {
    return (
      <div className="space-y-4">
        <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-800 space-y-2">
          <div className="flex items-center gap-2 font-bold text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Password Updated Successfully!</span>
          </div>
          <p className="text-slate-600 leading-relaxed">
            Your workspace password for <strong>{email}</strong> has been updated and all old sessions have been signed out for security.
          </p>
        </div>

        <Button type="button" onClick={onBackToLogin} className="w-full font-bold justify-center">
          <span>Sign In with New Password</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={(e) => handleSendOtp(e, false)} className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-1">
            <p className="font-bold text-slate-900">Reset Password via 6-Digit Email OTP</p>
            <p className="text-[11px] text-slate-500">
              Enter your registered work email below. We&apos;ll send a 6-digit verification code valid for 10 minutes.
            </p>
          </div>

          <Input
            label="Registered Work Email Address"
            type="email"
            required
            value={email}
            onChange={(e) => updateEmail(e.target.value)}
            placeholder="broker@leadnivash.com"
            leftIcon={<Mail className="w-4 h-4 text-slate-400" />}
          />

          <Button type="submit" isLoading={loading} className="w-full font-bold justify-center min-h-[44px]">
            <KeyRound className="w-4 h-4 mr-1.5" />
            <span>Send 6-Digit Reset OTP</span>
          </Button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Remember your password? {backLabel}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerifyAndReset} className="space-y-4">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between gap-2">
            <span className="truncate">
              Reset OTP sent to: <strong>{email}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setOtp('');
                setErrorMsg(null);
              }}
              className="text-emerald-700 underline font-bold text-[11px] cursor-pointer shrink-0"
            >
              Change
            </button>
          </div>

          <Input
            label="Enter 6-Digit OTP Code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            leftIcon={<KeyRound className="w-4 h-4 text-slate-400" />}
            className="tracking-widest font-mono text-center text-lg"
          />

          <div className="relative">
            <Input
              label="New Password (min 8 chars)"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter strong new password"
              leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-8 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <Input
            label="Confirm New Password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            leftIcon={<Lock className="w-4 h-4 text-slate-400" />}
          />

          <div className="flex justify-between items-center text-xs">
            <button
              type="button"
              disabled={resending}
              onClick={() => handleSendOtp(undefined, true)}
              className="text-emerald-700 font-bold hover:underline cursor-pointer disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Resend Reset OTP'}
            </button>
            <button
              type="button"
              onClick={onBackToLogin}
              className="text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              {backLabel}
            </button>
          </div>

          <Button type="submit" isLoading={loading} className="w-full font-bold justify-center min-h-[44px]">
            <span>Verify OTP &amp; Reset Password</span>
            <CheckCircle2 className="w-4 h-4 ml-1.5" />
          </Button>
        </form>
      )}
    </div>
  );
};
