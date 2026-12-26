import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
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
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const step = TOUR_STEPS[tourStepIndex] || TOUR_STEPS[0];

  const measureTarget = useCallback(() => {
    if (tourPhase !== 'spotlight') {
      setRect(null);
      return;
    }
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const el = document.getElementById(step.targetId);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    // Clamp spotlight inside viewport slightly if taller than viewport
    const maxVisibleH = Math.min(r.height, window.innerHeight * 0.56);
    const top = Math.max(12, Math.min(r.top, window.innerHeight - maxVisibleH - 12));
    setRect({
      top: Math.max(8, top - PADDING),
      left: Math.max(8, r.left - PADDING),
      width: Math.min(window.innerWidth - 16, r.width + PADDING * 2),
      height: Math.min(window.innerHeight - 16, maxVisibleH + PADDING * 2),
    });
  }, [step.targetId, tourPhase]);

  // Scroll target element into view smoothly when step or page changes
  useEffect(() => {
    if (tourPhase !== 'spotlight') return;

    const scrollAndMeasure = () => {
      const el = document.getElementById(step.targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
      measureTarget();
    };

    const t1 = window.setTimeout(scrollAndMeasure, 120);
    const t2 = window.setTimeout(measureTarget, 420);
    const t3 = window.setTimeout(measureTarget, 750);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [tourPhase, step.targetId, currentPage, measureTarget]);

  useLayoutEffect(() => {
    if (tourPhase !== 'spotlight') return;
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [tourPhase, measureTarget]);

  // Keyboard navigation
  useEffect(() => {
    if (tourPhase === 'idle') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (tourPhase === 'complete') {
          finishTour();
        } else {
          skipTour();
        }
      } else if (tourPhase === 'spotlight') {
        if (e.key === 'ArrowRight' || e.key === 'Enter') {
          e.preventDefault();
          nextTourStep();
        } else if (e.key === 'ArrowLeft' && tourStepIndex > 0) {
          e.preventDefault();
          prevTourStep();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tourPhase, tourStepIndex, nextTourStep, prevTourStep, skipTour, finishTour]);

  // Compute safe, never-clipped tooltip position
  const tooltipWidth = Math.min(360, viewport.w - 32);
  const estimatedTooltipHeight = 250;
  let tooltipTop = Math.max(16, (viewport.h - estimatedTooltipHeight) / 2);
  let tooltipLeft = Math.max(16, (viewport.w - tooltipWidth) / 2);

  if (rect) {
    const spaceBelow = viewport.h - (rect.top + rect.height);
    const spaceAbove = rect.top;

    if (spaceBelow >= estimatedTooltipHeight + 20) {
      tooltipTop = rect.top + rect.height + 16;
    } else if (spaceAbove >= estimatedTooltipHeight + 20) {
      tooltipTop = Math.max(16, rect.top - estimatedTooltipHeight - 16);
    } else {
      // Anchor safely near bottom-center with clear viewport padding
      tooltipTop = Math.max(16, viewport.h - estimatedTooltipHeight - 24);
    }

    const idealLeft = rect.left + rect.width / 2 - tooltipWidth / 2;
    tooltipLeft = Math.max(16, Math.min(viewport.w - tooltipWidth - 16, idealLeft));
  }

  const StepIcon = STEP_ICONS[step.iconName];
  const progressPercent = ((tourStepIndex + 1) / TOUR_STEPS.length) * 100;

  return (
    <AnimatePresence>
      {/* WELCOME MODAL */}
      {tourPhase === 'welcome' && (
        <motion.div
          key="tour-welcome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-tour-heading"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-vanilla-animated/95 backdrop-blur-sm"
        >
          {/* Ambient warm glow */}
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
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 rounded-[26px] bg-cream-light border border-latte/55 overflow-hidden shadow-warm-lg"
          >
            {/* Copy column */}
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
                  onClick={startTour}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-all duration-150 shadow-warm-sm active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Let&apos;s Explore</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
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

            {/* Editorial 3D driving licence visual column */}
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
          className="fixed inset-0 z-[70] pointer-events-auto"
        >
          {/* Dim overlay using SVG mask so highlighted DOM element stays crystal clear */}
          <svg
            className="fixed inset-0 w-full h-full pointer-events-auto"
            aria-hidden="true"
            onClick={(e) => e.stopPropagation()}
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

          {/* Soft animated spotlight ring around the actual element */}
          {rect && (
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
              transition={{ type: 'spring', stiffness: 280, damping: 32 }}
              className="fixed rounded-[18px] border-2 border-cream-light/90 shadow-[0_0_0_4px_rgba(214,176,140,0.45)] pointer-events-none"
            />
          )}

          {/* Floating Tooltip Card */}
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              top: tooltipTop,
              left: tooltipLeft,
            }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: tooltipWidth }}
            className="fixed z-[72] rounded-2xl bg-cream-light border border-latte/75 p-5 sm:p-6 shadow-warm-lg text-espresso pointer-events-auto"
          >
            {/* Header row: icon + step count + skip */}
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
                onClick={skipTour}
                className="text-xs font-medium text-espresso-soft hover:text-espresso transition-colors whitespace-nowrap"
              >
                Skip Tour
              </button>
            </div>

            {/* Animated progress bar */}
            <div className="mt-3.5 h-1.5 w-full rounded-full bg-beige overflow-hidden">
              <motion.div
                initial={false}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-coffee"
              />
            </div>

            {/* Content */}
            <h2
              id="spotlight-step-title"
              className="mt-4 font-display text-xl font-semibold text-espresso leading-snug"
            >
              {step.title}
            </h2>
            <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
              {step.description}
            </p>

            {/* Footer controls */}
            <div className="mt-5 flex items-center justify-between gap-3">
              {tourStepIndex > 0 ? (
                <button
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
                onClick={nextTourStep}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap shadow-warm-sm active:scale-[0.98]"
              >
                <span>{tourStepIndex === TOUR_STEPS.length - 1 ? 'Finish' : 'Got it'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* FINAL COMPLETION SCREEN */}
      {tourPhase === 'complete' && (
        <motion.div
          key="tour-complete"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-complete-heading"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md rounded-[24px] bg-cream-light border border-latte/65 p-8 sm:p-10 text-center shadow-warm-lg"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 18 }}
              className="mx-auto mb-6 h-16 w-16 rounded-full bg-beige flex items-center justify-center text-coffee border border-latte/70"
            >
              <Check className="h-8 w-8 stroke-[2.5]" aria-hidden="true" />
            </motion.div>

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
