import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  Sparkles,
  Wrench,
  Plus,
  UserCircle2,
  ArrowRight,
  Check,
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';

export interface TourStep {
  id: string;
  tourId: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  preferredSide?: 'right' | 'top' | 'bottom' | 'left';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'dashboard',
    tourId: 'nav-dashboard',
    title: 'Dashboard',
    description:
      'Opens your home workspace (/app) showing live inventory counts, active buyers, and today’s matched deals.',
    icon: LayoutDashboard,
    preferredSide: 'right',
  },
  {
    id: 'quick-chat',
    tourId: 'nav-paste',
    title: 'Quick Chat AI',
    description:
      'Takes you to /app/paste — paste WhatsApp messages or speak in Hindi/English to extract listings and match buyers automatically.',
    icon: Sparkles,
    preferredSide: 'right',
  },
  {
    id: 'properties',
    tourId: 'nav-properties',
    title: 'Properties',
    description:
      'Opens your private property catalog (/app/properties) to add listings, protect owner contacts, and share masked flyers.',
    icon: Building2,
    preferredSide: 'right',
  },
  {
    id: 'buyers',
    tourId: 'nav-buyers',
    title: 'Buyers Vault',
    description:
      'Takes you to /app/buyers to manage client budgets, target sectors, urgency levels, and flyer inquiries.',
    icon: Users,
    preferredSide: 'right',
  },
  {
    id: 'tools',
    tourId: 'nav-tools',
    title: 'Broker Tools',
    description:
      'Opens /app/tools for instant Gaj/Marla converters, State Stamp Duty & Registry math, EMI, and commission splits.',
    icon: Wrench,
    preferredSide: 'right',
  },
  {
    id: 'quick-paste-shortcut',
    tourId: 'topbar-quick-paste',
    title: 'Quick Paste Shortcut (+)',
    description:
      'One-tap top shortcut from any page that jumps straight to Quick Chat AI (/app/paste).',
    icon: Plus,
    preferredSide: 'bottom',
  },
  {
    id: 'account-menu',
    tourId: 'topbar-avatar',
    title: 'Account & Help Menu',
    description:
      'Opens Agency Settings, RERA badge setup, Lead Inbox, Video Guide, or lets you replay this tour anytime.',
    icon: UserCircle2,
    preferredSide: 'bottom',
  },
];

export const startInteractiveTour = () => {
  window.dispatchEvent(new CustomEvent('leadnivash_start_tour'));
};

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findVisibleTargetRect(tourId: string): TargetRect | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-tour-id="${tourId}"]`);
  for (const el of candidates) {
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    }
  }
  return null;
}

export const OnboardingTour: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1200, height: 800 });

  const storageKey = user?._id
    ? `leadnivash_tour_seen_${user._id}`
    : 'leadnivash_tour_seen_v1';

  // Auto-launch once for first-time authenticated users
  useEffect(() => {
    if (!user) return;
    try {
      const hasSeenTour = localStorage.getItem(storageKey);
      if (!hasSeenTour) {
        const timer = setTimeout(() => setIsOpen(true), 900);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors cleanly
    }
  }, [user, storageKey]);

  // Listen for manual replay trigger from AvatarMenu or Settings
  useEffect(() => {
    const handleStartTour = () => {
      setCurrentStepIndex(0);
      setIsOpen(true);
      if (location.pathname !== '/app') {
        navigate('/app');
      }
    };

    window.addEventListener('leadnivash_start_tour', handleStartTour);
    return () => window.removeEventListener('leadnivash_start_tour', handleStartTour);
  }, [location.pathname, navigate]);

  const step = TOUR_STEPS[currentStepIndex]!;
  const StepIcon = step.icon;
  const isLastStep = currentStepIndex === TOUR_STEPS.length - 1;

  const measureTarget = useCallback(() => {
    if (!isOpen) return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    setTargetRect(findVisibleTargetRect(step.tourId));
  }, [isOpen, step.tourId]);

  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(measureTarget);
    const timer = setTimeout(measureTarget, 120);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, measureTarget]);

  const handleSkip = useCallback(() => {
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {
      // Ignore storage errors cleanly
    }
    setIsOpen(false);
  }, [storageKey]);

  const handleNext = useCallback(() => {
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleSkip();
    }
  }, [currentStepIndex, handleSkip]);

  // Keyboard shortcuts (Esc = Skip, ArrowRight/Enter = Next)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkip();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleNext, handleSkip]);

  if (!isOpen) return null;

  // Compute compact popover card coordinates + directional arrow placement
  const cardWidth = Math.min(320, viewport.width - 24);
  const gap = 14;
  let cardTop = Math.max(16, Math.round(viewport.height / 2 - 90));
  let cardLeft = Math.round((viewport.width - cardWidth) / 2);
  let arrowSide: 'left' | 'top' | 'bottom' | null = null;
  let arrowOffset = 24;

  if (targetRect) {
    const isBottomBar = targetRect.top > viewport.height * 0.72;
    const canPlaceRight =
      step.preferredSide === 'right' &&
      targetRect.left + targetRect.width + gap + cardWidth + 16 <= viewport.width;

    if (canPlaceRight) {
      cardLeft = targetRect.left + targetRect.width + gap;
      cardTop = Math.min(
        Math.max(16, targetRect.top + targetRect.height / 2 - 72),
        viewport.height - 190
      );
      arrowSide = 'left';
      arrowOffset = Math.min(
        Math.max(18, targetRect.top + targetRect.height / 2 - cardTop - 6),
        120
      );
    } else if (isBottomBar || targetRect.top + targetRect.height + 190 > viewport.height) {
      // Place cleanly above bottom mobile nav button
      cardLeft = Math.min(
        Math.max(12, targetRect.left + targetRect.width / 2 - cardWidth / 2),
        viewport.width - cardWidth - 12
      );
      cardTop = Math.max(16, targetRect.top - 178);
      arrowSide = 'bottom';
      arrowOffset = Math.min(
        Math.max(20, targetRect.left + targetRect.width / 2 - cardLeft - 6),
        cardWidth - 28
      );
    } else {
      // Place cleanly below top bar buttons
      cardLeft = Math.min(
        Math.max(12, targetRect.left + targetRect.width / 2 - cardWidth / 2),
        viewport.width - cardWidth - 12
      );
      cardTop = Math.min(targetRect.top + targetRect.height + gap, viewport.height - 190);
      arrowSide = 'top';
      arrowOffset = Math.min(
        Math.max(20, targetRect.left + targetRect.width / 2 - cardLeft - 6),
        cardWidth - 28
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`${step.title} — Product Tour`}
    >
      {/* Dimmed backdrop cutout when a target element is highlighted, otherwise soft backdrop */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-xl pointer-events-none transition-all duration-200 ease-out ring-2 ring-lime shadow-[0_0_0_9999px_rgba(18,20,15,0.58)]"
          style={{
            top: Math.max(4, targetRect.top - 4),
            left: Math.max(4, targetRect.left - 4),
            width: targetRect.width + 8,
            height: targetRect.height + 8,
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-ink-black/55 backdrop-blur-[1px]"
          onClick={handleSkip}
        />
      )}

      {/* Click-blocker overlay on backdrop areas outside spotlight */}
      <div
        aria-hidden="true"
        className="fixed inset-0"
        onClick={handleSkip}
      />

      {/* Compact SaaS Spotlight Tooltip Card */}
      <div
        className="fixed z-10 bg-white border border-line rounded-2xl shadow-2xl shadow-ink-black/25 p-4 text-left transition-all duration-200 ease-out"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pointer Arrow */}
        {arrowSide === 'left' && (
          <span
            aria-hidden="true"
            className="absolute -left-1.5 w-3 h-3 bg-white border-l border-b border-line rotate-45"
            style={{ top: arrowOffset }}
          />
        )}
        {arrowSide === 'top' && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 w-3 h-3 bg-white border-l border-t border-line rotate-45"
            style={{ left: arrowOffset }}
          />
        )}
        {arrowSide === 'bottom' && (
          <span
            aria-hidden="true"
            className="absolute -bottom-1.5 w-3 h-3 bg-white border-r border-b border-line rotate-45"
            style={{ left: arrowOffset }}
          />
        )}

        {/* Header: Icon + Name + Step Counter */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-brand-50 border border-brand-600/20 text-brand-700 flex items-center justify-center shrink-0">
              <StepIcon className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-ink-900 font-jakarta truncate">
              {step.title}
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-ink-500 tabular-nums shrink-0">
            {currentStepIndex + 1}/{TOUR_STEPS.length}
          </span>
        </div>

        {/* Short 1-2 line description */}
        <p className="text-xs leading-relaxed text-ink-700 mb-4">
          {step.description}
        </p>

        {/* Footer: strictly Skip + Next */}
        <div className="flex items-center justify-between pt-2.5 border-t border-line/80">
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-semibold text-ink-500 hover:text-ink-900 px-2 py-1 rounded-lg hover:bg-surface-hover transition cursor-pointer"
          >
            Skip
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-ink-black hover:bg-brand-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <span>{isLastStep ? 'Done' : 'Next'}</span>
            {isLastStep ? (
              <Check className="w-3.5 h-3.5 text-lime" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-lime" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
