import { ArrowRight, ShieldCheck, X } from 'lucide-react';
import type { ApplicationRecord } from '../../types/driveease';

export function RecoveryBanner({
  application,
  stepLabel,
  onResume,
  onDismiss,
  title = "Don't worry! Your application progress has been saved.",
  description,
}: {
  application: ApplicationRecord;
  stepLabel?: string;
  onResume: () => void;
  onDismiss?: () => void;
  title?: string;
  description?: string;
}) {
  const formattedTime = (() => {
    if (!application.lastSavedAt) return application.updatedAt;
    try {
      const d = new Date(application.lastSavedAt);
      if (Number.isNaN(d.getTime())) return application.updatedAt;
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return application.updatedAt;
    }
  })();

  return (
    <section
      role="status"
      aria-live="polite"
      className="rounded-[22px] border border-[#b88a5a]/55 bg-[#fbf8f1] p-5 sm:p-6 shadow-warm-sm"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <span className="h-10 w-10 rounded-xl bg-[#e8dcc3] flex items-center justify-center text-[#7a4f34] shrink-0 mt-0.5">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-espresso">
              {title}
            </h2>
            <p className="text-xs sm:text-sm text-espresso-muted leading-relaxed">
              {description ||
                `You can safely continue where you left off on ${application.serviceName} (${application.referenceNumber})${
                  stepLabel ? ` — ${stepLabel}` : ''
                }. Last saved ${formattedTime}.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm whitespace-nowrap cursor-pointer"
          >
            <span>Resume Application</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss recovery notice"
              className="p-2 rounded-lg text-espresso-soft hover:bg-beige/60 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
