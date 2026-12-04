import React from 'react';
import { clsx } from 'clsx';
import { BrandLogoIcon } from './BrandLogo';

export interface BrandLoaderProps {
  /** Render centered full-viewport loading stage (uses app cream surface) */
  fullScreen?: boolean;
  /** Icon footprint scale */
  size?: 'sm' | 'md' | 'lg';
  /** Screen-reader status label (visual stays clean without visible text clutter) */
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLoaderProps['size']>, string> = {
  sm: 'w-7 h-7',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
};

/**
 * Minimal, subtle rotating & breathing LeadNivash brand mark loader.
 */
export const BrandLoader: React.FC<BrandLoaderProps> = ({
  fullScreen = false,
  size = 'md',
  label = 'Loading LeadNivash workspace',
  className,
}) => {
  const mark = (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={clsx(
        'relative inline-flex items-center justify-center select-none',
        !fullScreen && className
      )}
    >
      {/* Ultra-subtle ambient brand halo behind rotating mark */}
      <span
        aria-hidden="true"
        className="absolute inset-0 scale-150 rounded-full bg-brand-600/10 blur-md animate-brand-fade"
      />
      <span className="relative inline-flex items-center justify-center animate-brand-fade">
        <span className={clsx('inline-flex items-center justify-center animate-brand-rotate', SIZE_CLASSES[size])}>
          <BrandLogoIcon className="w-full h-full drop-shadow-2xs" />
        </span>
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );

  if (!fullScreen) {
    return mark;
  }

  return (
    <div className={clsx('min-h-screen w-full flex items-center justify-center bg-cream', className)}>
      {mark}
    </div>
  );
};
