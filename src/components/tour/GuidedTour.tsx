import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  CreditCard,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  Route,
} from 'lucide-react';
import { ASSET_PATHS, TOUR_STEPS } from '../../data/officialData';
import { useApp } from '../../context/AppContext';
import type { TourStep } from '../../types/driveease';
import { BrandLogo } from '../ui/BrandLogo';
import { SafeImage } from '../ui/SafeImage';

const STEP_ICONS: Record<TourStep['iconName'], typeof Home> = {
  home: Home,
  compass: Compass,
  'file-text': FileText,
  folder: FolderOpen,
  'credit-card': CreditCard,
  route: Route,
  'help-circle': HelpCircle,
};

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface SavedBodyStyles {
  scrollX: number;
  scrollY: number;
  htmlOverflow: string;
  htmlOverflowX: string;
  bodyOverflow: string;
  bodyOverflowX: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyRight: string;
  bodyWidth: string;
  bodyPaddingRight: string;
}

const PADDING = 10;

export function GuidedTour() {
  const {
    tourPhase,
    tourStepIndex,
    startTour,
    skipTour,
    nextTourStep,
    prevTourStep,
    finishTour,
    currentPage,
  } = useApp();

  const [rect, setRect] = useState<HighlightRect | null>(null);
  const [tooltipSize, setTooltipSize] = useState({ h: 245 });
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const savedLockRef = useRef<SavedBodyStyles | null>(null);
  const isLockedRef = useRef(false);

  const step = TOUR_STEPS[tourStepIndex] || TOUR_STEPS[0];
  const isTourOpen = tourPhase !== 'idle';

  const unlockScroll = useCallback((restorePosition: boolean) => {
    const saved = savedLockRef.current;
    if (!isLockedRef.current && !saved) return;

    const html = document.documentElement;
    const body = document.body;

    if (saved) {
      html.style.overflow = saved.htmlOverflow;
      html.style.overflowX = saved.htmlOverflowX;
      body.style.overflow = saved.bodyOverflow;
      body.style.overflowX = saved.bodyOverflowX;
      body.style.position = saved.bodyPosition;
      body.style.top = saved.bodyTop;
      body.style.left = saved.bodyLeft;
      body.style.right = saved.bodyRight;
      body.style.width = saved.bodyWidth;
      body.style.paddingRight = saved.bodyPaddingRight;
      if (restorePosition) {
        window.scrollTo({ top: saved.scrollY, left: saved.scrollX, behavior: 'auto' });
      }
    } else {
      html.style.overflow = '';
      html.style.overflowX = '';
      body.style.overflow = '';
      body.style.overflowX = '';
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      body.style.width = '';
      body.style.paddingRight = '';
    }

    isLockedRef.current = false;
    savedLockRef.current = null;
  }, []);

  const lockScrollAt = useCallback((targetX: number, targetY: number) => {
    const html = document.documentElement;
    const body = document.body;

    if (!savedLockRef.current) {
      const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);
      savedLockRef.current = {
        scrollX: window.scrollX || 0,
        scrollY: window.scrollY || 0,
        htmlOverflow: html.style.overflow,
        htmlOverflowX: html.style.overflowX,
        bodyOverflow: body.style.overflow,
        bodyOverflowX: body.style.overflowX,
        bodyPosition: body.style.position,
        bodyTop: body.style.top,
        bodyLeft: body.style.left,
        bodyRight: body.style.right,
        bodyWidth: body.style.width,
        bodyPaddingRight: body.style.paddingRight,
      };
      if (scrollbarWidth > 0) {
        body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }

    html.style.overflow = 'hidden';
    html.style.overflowX = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overflowX = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${Math.max(0, targetY)}px`;
    body.style.left = `-${Math.max(0, targetX)}px`;
    body.style.right = '0';
    body.style.width = '100%';
    isLockedRef.current = true;
  }, []);

  const measureTarget = useCallback(() => {
    if (tourPhase !== 'spotlight') {
      setRect(null);
      return;
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport({ w: vw, h: vh });

    const el = document.getElementById(step.targetId);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const maxVisibleH = Math.min(Math.max(r.height, 44), vh * 0.56);
    const clampedTop = Math.max(12, Math.min(r.top, vh - maxVisibleH - 12));
    setRect({
      top: Math.max(8, clampedTop - PADDING),
      left: Math.max(8, r.left - PADDING),
      width: Math.min(vw - 16, Math.max(44, r.width) + PADDING * 2),
      height: Math.min(vh - 16, maxVisibleH + PADDING * 2),
    });
  }, [step.targetId, tourPhase]);

  // Toggle inert on background app shell while any tour phase is open
  useEffect(() => {
    const appShell = document.getElementById('driveease-app-shell');
    if (!appShell) return;
    if (isTourOpen) {
      appShell.setAttribute('inert', '');
      appShell.setAttribute('aria-hidden', 'true');
    } else {
      appShell.removeAttribute('inert');
      appShell.removeAttribute('aria-hidden');
    }
    return () => {
      appShell.removeAttribute('inert');
      appShell.removeAttribute('aria-hidden');
    };
  }, [isTourOpen]);

  // Block wheel & touch scrolling behind the overlay while locked
  useEffect(() => {
    if (!isTourOpen) return;

    const preventBgScroll = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-tour-scrollable="true"]')) return;
      e.preventDefault();
    };

    window.addEventListener('wheel', preventBgScroll, { passive: false });
    window.addEventListener('touchmove', preventBgScroll, { passive: false });
    return () => {
      window.removeEventListener('wheel', preventBgScroll);
      window.removeEventListener('touchmove', preventBgScroll);
    };
  }, [isTourOpen]);

  // Lock background for Welcome & Complete modals, and cleanly restore on close / unmount
  useEffect(() => {
    if (tourPhase === 'welcome' || tourPhase === 'complete') {
      lockScrollAt(window.scrollX || 0, window.scrollY || 0);
      setRect(null);
    } else if (tourPhase === 'idle') {
      unlockScroll(false);
      setRect(null);
    }
  }, [tourPhase, lockScrollAt, unlockScroll]);

  // Always release scroll lock on unmount
  useEffect(() => {
    return () => {
      unlockScroll(true);
    };
  }, [unlockScroll]);

  // For Spotlight steps: position target BEFORE locking body so the page never drifts or shifts
  useLayoutEffect(() => {
    if (tourPhase !== 'spotlight') return;

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    let fallbackTimer = 0;

    const positionAndLock = () => {
      if (cancelled) return;

      // Temporarily release fixed positioning ONLY to bring the new step's target into view cleanly
      const html = document.documentElement;
      const body = document.body;
      if (isLockedRef.current) {
        body.style.position = '';
        body.style.top = '';
        body.style.left = '';
        body.style.right = '';
        body.style.width = '';
        html.style.overflow = '';
        body.style.overflow = '';
      }

      const el = document.getElementById(step.targetId);
      if (el) {
        // Instantly position page so target sits comfortably in upper/center viewport
        const headerOffset = window.innerWidth >= 1024 ? 84 : 72;
        const rawTop = el.getBoundingClientRect().top + window.scrollY;
        const desiredY = Math.max(0, Math.round(rawTop - headerOffset));
        window.scrollTo({ top: desiredY, left: 0, behavior: 'auto' });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }

      const lockedX = window.scrollX || 0;
      const lockedY = window.scrollY || 0;

      lockScrollAt(lockedX, lockedY);
      measureTarget();
    };

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        positionAndLock();
        // Single verification pass in case an image/layout settled right after mount
        fallbackTimer = window.setTimeout(() => {
          if (!cancelled) measureTarget();
        }, 120);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(fallbackTimer);
    };
  }, [tourPhase, step.targetId, currentPage, lockScrollAt, measureTarget]);

  // Measure actual tooltip height so it never clips off-screen
  useLayoutEffect(() => {
    if (tourPhase !== 'spotlight' || !tooltipRef.current) return;
    const h = Math.round(tooltipRef.current.getBoundingClientRect().height);
    if (h > 80 && Math.abs(h - tooltipSize.h) > 6) {
      setTooltipSize({ h });
    }
  }, [tourPhase, step.id, viewport.w, viewport.h, tooltipSize.h]);

  // Re-measure ONLY on viewport resize (never continuously on scroll!)
  useEffect(() => {
    if (tourPhase !== 'spotlight') return;
    let resizeRaf = 0;
    const onResize = () => {
      window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(measureTarget);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.cancelAnimationFrame(resizeRaf);
      window.removeEventListener('resize', onResize);
    };
  }, [tourPhase, measureTarget]);

  // Keyboard navigation & blocking background scroll keys
  useEffect(() => {
    if (tourPhase === 'idle') return;
    const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (tourPhase === 'complete') {
          finishTour();
        } else {
          skipTour();
        }
        return;
      }

      if (tourPhase === 'spotlight') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          nextTourStep();
          return;
        }
        if (e.key === 'ArrowLeft' && tourStepIndex > 0) {
          e.preventDefault();
          prevTourStep();
          return;
        }
      }

      // Block background scrolling keys unless focused on a button performing its own action
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (scrollKeys.has(e.key) && tag !== 'BUTTON' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tourPhase, tourStepIndex, nextTourStep, prevTourStep, skipTour, finishTour]);

  if (tourPhase === 'idle') {
    return null;
  }

  // Compute safe, clamped tooltip coordinates inside viewport
  const margin = 16;
  const tooltipWidth = Math.min(372, viewport.w - margin * 2);
  const tooltipHeight = Math.min(tooltipSize.h, viewport.h - margin * 2);

  let tooltipTop = Math.max(margin, (viewport.h - tooltipHeight) / 2);
  let tooltipLeft = Math.max(margin, (viewport.w - tooltipWidth) / 2);

  if (rect) {
    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;

    if (spaceBelow >= tooltipHeight + 20) {
      tooltipTop = rect.top + rect.height + 14;
    } else if (spaceAbove >= tooltipHeight + 20) {
      tooltipTop = Math.max(margin, rect.top - tooltipHeight - 14);
    } else {
      tooltipTop = Math.max(margin, viewport.h - tooltipHeight - margin);
    }

    const idealLeft = rect.left + rect.width / 2 - tooltipWidth / 2;
    tooltipLeft = Math.max(margin, Math.min(viewport.w - tooltipWidth - margin, idealLeft));
  }

  const StepIcon = STEP_ICONS[step.iconName];
  const progressPercent = ((tourStepIndex + 1) / TOUR_STEPS.length) * 100;

  return (
    <AnimatePresence mode="sync">
      {/* WELCOME MODAL */}
      {tourPhase === 'welcome' && (
        <motion.div
          key="tour-welcome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-tour-heading"
          data-tour-scrollable="true"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-vanilla-animated/95 backdrop-blur-sm"
        >
          <div
            aria-hidden="true"
            className="animate-float-a absolute top-[12%] left-[14%] h-72 w-72 rounded-full opacity-55 blur-[85px] pointer-events-none"
            style={{ background: 'radial-gradient(circle, #d6b08c 0%, transparent 72%)' }}
          />
          <div
            aria-hidden="true"
            className="animate-float-b absolute bottom-[10%] right-[12%] h-80 w-80 rounded-full opacity-45 blur-[95px] pointer-events-none"
            style={{ background: 'radial-gradient(circle, #e8dcc3 0%, transparent 72%)' }}
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 rounded-[26px] bg-cream-light border border-latte/55 overflow-hidden shadow-warm-lg my-auto"
          >
            <div className="md:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
              <div className="mb-8">
                <BrandLogo size="md" />
              </div>

              <h1
                id="welcome-tour-heading"
                className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-espresso leading-[1.12] [text-wrap:balance]"
              >
                Welcome to DriveEase
              </h1>
              <p className="mt-3 text-lg text-coffee font-medium leading-snug">
                Your driving licence journey, made simpler.
              </p>
              <p className="mt-4 text-sm sm:text-[15px] text-espresso-muted leading-relaxed max-w-md">
                Take a quick guided tour to see how you can discover services, complete step-by-step applications, organise documents, and follow your progress from one calm workspace.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={startTour}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-all duration-150 shadow-warm-sm active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Let&apos;s Explore</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={skipTour}
                  className="px-5 py-3 rounded-xl border border-beige-deep text-espresso-muted text-sm font-medium hover:text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                >
                  Skip Tour
                </button>
              </div>
              <p className="mt-5 text-xs text-espresso-soft">
                7 short interactive highlights · Skip anytime
              </p>
            </div>

            <div className="hidden md:block md:col-span-5 relative bg-beige min-h-[380px]">
              <SafeImage
                src={ASSET_PATHS.dlCard}
                alt="3D illustration of a modern driving licence smart card over a curved cream road"
                fallbackTitle="DriveEase"
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-espresso/28 via-transparent to-transparent"
              />
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* INTERACTIVE SPOTLIGHT WALKTHROUGH */}
      {tourPhase === 'spotlight' && (
        <div
          key="tour-spotlight"
          role="dialog"
          aria-modal="true"
          aria-labelledby="spotlight-step-title"
          className="fixed inset-0 z-[70] pointer-events-auto overflow-hidden"
          style={{ touchAction: 'none' }}
        >
          {/* Dim overlay using SVG mask so highlighted DOM element stays crystal clear & unclickable */}
          <svg
            className="fixed inset-0 w-full h-full pointer-events-auto select-none"
            aria-hidden="true"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <defs>
              <mask id="driveease-spotlight-mask">
                <rect x="0" y="0" width="100%" height="100%" fill="white" />
                {rect && (
                  <rect
                    x={rect.left}
                    y={rect.top}
                    width={rect.width}
                    height={rect.height}
                    rx={18}
                    ry={18}
                    fill="black"
                  />
                )}
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill="rgba(59, 42, 32, 0.56)"
              mask="url(#driveease-spotlight-mask)"
            />
          </svg>

          {/* Click shield inside the spotlight hole so background nav/buttons cannot be clicked */}
          {rect && (
            <div
              aria-hidden="true"
              className="fixed rounded-[18px] border-2 border-cream-light/95 shadow-[0_0_0_4px_rgba(214,176,140,0.48)] pointer-events-auto"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
              onClick={(e) => e.stopPropagation()}
            />
          )}

          {/* Fixed-position stationary Tooltip Card */}
          <div
            ref={tooltipRef}
            style={{
              width: tooltipWidth,
              top: tooltipTop,
              left: tooltipLeft,
            }}
            className="fixed z-[72] rounded-2xl bg-cream-light border border-latte/75 p-5 sm:p-6 shadow-warm-lg text-espresso pointer-events-auto"
          >
            <motion.div
              key={step.id}
              initial={{ opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16 }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-beige text-coffee">
                    <StepIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium text-espresso-soft tabular-nums">
                    {tourStepIndex + 1} of {TOUR_STEPS.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={skipTour}
                  className="text-xs font-medium text-espresso-soft hover:text-espresso transition-colors whitespace-nowrap"
                >
                  Skip Tour
                </button>
              </div>

              <div className="mt-3.5 h-1.5 w-full rounded-full bg-beige overflow-hidden">
                <div
                  style={{ width: `${progressPercent}%` }}
                  className="h-full rounded-full bg-coffee transition-[width] duration-200"
                />
              </div>

              <h2
                id="spotlight-step-title"
                className="mt-4 font-display text-xl font-semibold text-espresso leading-snug"
              >
                {step.title}
              </h2>
              <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
                {step.description}
              </p>

              <div className="mt-5 flex items-center justify-between gap-3">
                {tourStepIndex > 0 ? (
                  <button
                    type="button"
                    onClick={prevTourStep}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-beige-deep text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-espresso-soft">Use arrow keys or buttons</span>
                )}

                <button
                  type="button"
                  onClick={nextTourStep}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap shadow-warm-sm active:scale-[0.98]"
                >
                  <span>{tourStepIndex === TOUR_STEPS.length - 1 ? 'Finish' : 'Got it'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      )}

      {/* FINAL COMPLETION SCREEN */}
      {tourPhase === 'complete' && (
        <motion.div
          key="tour-complete"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-complete-heading"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md rounded-[24px] bg-cream-light border border-latte/65 p-8 sm:p-10 text-center shadow-warm-lg"
          >
            <div className="mx-auto mb-6 h-16 w-16 rounded-full bg-beige flex items-center justify-center text-coffee border border-latte/70">
              <Check className="h-8 w-8 stroke-[2.5]" aria-hidden="true" />
            </div>

            <h2
              id="tour-complete-heading"
              className="font-display text-3xl font-semibold text-espresso"
            >
              You&apos;re all set!
            </h2>
            <p className="mt-3 text-sm sm:text-[15px] text-espresso-muted leading-relaxed">
              You now know your way around DriveEase. Let&apos;s make your driving licence journey simpler.
            </p>

            <div className="mt-8 flex flex-col gap-3">
              <button
                type="button"
                onClick={finishTour}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm active:scale-[0.98]"
              >
                <span>Explore DriveEase</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <p className="text-xs text-espresso-soft">
                You can replay this walkthrough anytime in Help &amp; Support or Settings.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
