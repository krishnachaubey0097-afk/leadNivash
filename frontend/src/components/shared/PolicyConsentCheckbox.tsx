import React from 'react';
import { Link } from 'react-router-dom';

export const POLICY_VERSION = '2026-12-02';

export interface PolicyConsentCheckboxProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  actionLabel?: string;
}

/**
 * Shared affirmative legal consent checkbox used across Login and Registration flows
 * for India DPDP Act 2023 and contractual compliance.
 */
export const PolicyConsentCheckbox: React.FC<PolicyConsentCheckboxProps> = ({
  id,
  checked,
  onChange,
  actionLabel = 'continue',
}) => {
  return (
    <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50/90 border border-slate-200/90 text-[11px] text-slate-700 leading-relaxed text-left">
      <input
        type="checkbox"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer shrink-0"
      />
      <label htmlFor={id} className="cursor-pointer select-none">
        To {actionLabel}, I agree to leadNivash&apos;s{' '}
        <Link to="/terms" target="_blank" className="text-emerald-700 underline font-semibold">
          Terms of Service
        </Link>
        ,{' '}
        <Link to="/privacy" target="_blank" className="text-emerald-700 underline font-semibold">
          Privacy Policy
        </Link>
        ,{' '}
        <Link to="/refund" target="_blank" className="text-emerald-700 underline font-semibold">
          Refund Policy
        </Link>
        , and{' '}
        <Link to="/disclaimer" target="_blank" className="text-emerald-700 underline font-semibold">
          Disclaimer
        </Link>
        , and confirm I am 18 years of age or older.
      </label>
    </div>
  );
};
