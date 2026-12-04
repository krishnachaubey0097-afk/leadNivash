import React from 'react';
import { clsx } from 'clsx';
import { BrandLogoIcon } from './BrandLogo';

export interface BrandLoaderProps {
  /** Render centered full-viewport loading stage (uses app cream surface) */
  fullScreen?: boolean;
  /** Icon footprint scale */
  size?: 'sm' | 'md' | 'lg';
  /** Screen-reader status label (visual stays minimal without visible text clutter) */
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLoaderProps['size']>, string> = {
  sm: 'w-8 h-8',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
};

/**
 * Minimal, subtle fade-in and fade-out LeadNivash brand mark loader.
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
      <span
        aria-hidden="true"
        className="inline-flex items-center justify-center animate-brand-fade"
      >
        <span className={clsx('inline-flex items-center justify-center', SIZE_CLASSES[size])}>
          <BrandLogoIcon className="w-full h-full" />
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
