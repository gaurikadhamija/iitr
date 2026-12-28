import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileWarning,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type { DocumentReadinessSummary } from '../../types/driveease';

export function DocumentReadinessPanel({
  summary,
  serviceName,
  compact = false,
  onActionClick,
  actionLabel = 'Check & Fix Documents',
}: {
  summary: DocumentReadinessSummary;
  serviceName?: string;
  compact?: boolean;
  onActionClick?: () => void;
  actionLabel?: string;
}) {
  const barTone =
    summary.isReadyForSubmission
      ? 'bg-[#3c5e3a]'
      : summary.readinessPct >= 50
      ? 'bg-[#b88a5a]'
      : 'bg-[#9c4332]';

  const statusHeading = summary.isReadyForSubmission
    ? 'Ready for prototype submission'
    : summary.invalidCount > 0
    ? `${summary.invalidCount} document${summary.invalidCount === 1 ? '' : 's'} need attention before continuing`
    : `${summary.missingCount} mandatory document${summary.missingCount === 1 ? '' : 's'} still missing`;

  const metrics = [
    { label: 'Required', value: summary.requiredCount, tone: 'text-espresso' },
    { label: 'Uploaded', value: summary.uploadedCount, tone: 'text-coffee' },
    { label: 'Locally Validated', value: summary.validatedCount, tone: 'text-[#3c5e3a]' },
    { label: 'Awaiting Review', value: summary.pendingReviewCount, tone: 'text-[#845324]' },
    { label: 'Missing (Req.)', value: summary.missingCount, tone: summary.missingCount > 0 ? 'text-[#963d2c]' : 'text-espresso-soft' },
    { label: 'Invalid / Flagged', value: summary.invalidCount, tone: summary.invalidCount > 0 ? 'text-[#963d2c]' : 'text-espresso-soft' },
  ];

  return (
    <section
      aria-label="Document Readiness Summary"
      className={`rounded-[22px] border border-beige-deep/85 bg-cream-light/95 shadow-warm-sm ${
        compact ? 'p-5 space-y-4' : 'p-6 sm:p-7 space-y-5'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${
                summary.isReadyForSubmission
                  ? 'bg-[#eef2ec] text-[#3c5e3a]'
                  : summary.invalidCount > 0 || summary.missingCount > 0
                  ? 'bg-[#f8e8e4] text-[#963d2c]'
                  : 'bg-[#f6ece0] text-[#845324]'
              }`}
            >
              {summary.isReadyForSubmission ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : summary.invalidCount > 0 ? (
                <FileWarning className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-espresso">
              Document Readiness Checker
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-espresso-muted">
            {serviceName ? `${serviceName} · ` : ''}
            {statusHeading}
          </p>
        </div>

        <div className="flex items-baseline gap-2 sm:text-right shrink-0">
          <motion.span
            key={summary.readinessPct}
            initial={{ opacity: 0.4, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className="font-display text-3xl sm:text-4xl font-semibold text-espresso tabular-nums"
          >
            {summary.readinessPct}%
          </motion.span>
          <span className="text-xs text-espresso-soft font-medium">ready</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="h-2.5 w-full rounded-full bg-beige overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${summary.readinessPct}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className={`h-full rounded-full ${barTone}`}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-espresso-soft">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#3c5e3a]">
              <span className="h-2 w-2 rounded-full bg-[#3c5e3a]" aria-hidden="true" />
              Locally validated
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#845324]">
              <span className="h-2 w-2 rounded-full bg-[#b88a5a]" aria-hidden="true" />
              Pending review / attention
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#963d2c]">
              <span className="h-2 w-2 rounded-full bg-[#9c4332]" aria-hidden="true" />
              Missing or invalid
            </span>
          </div>
          {summary.hasPrototypeRules && (
            <span className="font-medium text-coffee">Prototype checklist rules</span>
          )}
        </div>
      </div>

      {/* Metric Grid */}
      <div className={`grid ${compact ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'} gap-2.5`}>
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl bg-beige/45 border border-beige-deep/75 px-3 py-2.5"
          >
            <p className="text-[11px] text-espresso-soft leading-tight">{m.label}</p>
            <p className={`mt-1 font-display text-xl sm:text-2xl font-semibold tabular-nums ${m.tone}`}>
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Blocking issues preview */}
      {!compact && summary.blockingIssues.length > 0 && (
        <div className="rounded-xl bg-[#f8e8e4]/80 border border-[#9c4332]/25 p-4 space-y-2">
          <p className="text-xs font-semibold text-[#7c3022] inline-flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Action needed before submission</span>
          </p>
          <ul className="space-y-1 text-xs text-[#7c3022] list-disc list-inside">
            {summary.blockingIssues.slice(0, 4).map((issue, idx) => (
              <li key={idx}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Honest Local Check vs Government Verification distinction */}
      <div className="rounded-xl bg-beige/55 border border-latte/45 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="flex items-start gap-2 text-[11px] text-espresso-muted leading-relaxed">
          <Info className="h-3.5 w-3.5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-espresso">Local check vs official verification:</strong>{' '}
            Green checks confirm only that your file passed DriveEase&apos;s client-side format, size, and integrity checks. Official identity verification happens only on Parivahan / Sarathi.
          </span>
        </p>
        {onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="px-3.5 py-1.5 rounded-lg bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            {summary.isReadyForSubmission ? (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                View Checklist
              </span>
            ) : (
              actionLabel
            )}
          </button>
        )}
      </div>
    </section>
  );
}
