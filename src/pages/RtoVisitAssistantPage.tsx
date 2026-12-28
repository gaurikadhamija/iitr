import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileCheck2,
  Info,
  MapPin,
  Printer,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildVisitChecklist,
  buildVisitTimeline,
  computeVisitReadiness,
  findRtoMetadata,
} from '../lib/rtoVisitChecklist';
import type { VisitChecklistItem } from '../types/driveease';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { BrandLogo } from '../components/ui/BrandLogo';

const CATEGORY_ORDER: VisitChecklistItem['category'][] = [
  'documents',
  'confirmations',
  'service',
  'day-of',
];

export function RtoVisitAssistantPage() {
  const {
    allAppointments,
    allApplications,
    allPayments,
    getReadinessForApplication,
    visitChecklists,
    toggleVisitChecklistItem,
    resetVisitChecklist,
    navigate,
    language,
    t,
  } = useApp();

  const activeAppointments = useMemo(
    () =>
      allAppointments.filter(
        (a) => a.status === 'Confirmed' || a.status === 'Rescheduled' || a.status === 'Pending Slot'
      ),
    [allAppointments]
  );

  const [selectedAptId, setSelectedAptId] = useState<string>(activeAppointments[0]?.id || '');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const activeAppointment = useMemo(() => {
    if (selectedAptId) {
      const found = activeAppointments.find((a) => a.id === selectedAptId);
      if (found) return found;
    }
    return activeAppointments[0] || null;
  }, [activeAppointments, selectedAptId]);

  const linkedApp = useMemo(() => {
    if (!activeAppointment) return null;
    return allApplications.find((a) => a.id === activeAppointment.applicationId) || null;
  }, [activeAppointment, allApplications]);

  const docReadiness = useMemo(() => {
    if (!linkedApp) return null;
    return getReadinessForApplication(linkedApp.id);
  }, [linkedApp, getReadinessForApplication]);

  const hasSuccessfulPayment = useMemo(() => {
    if (!activeAppointment) return false;
    return allPayments.some(
      (p) => p.applicationId === activeAppointment.applicationId && p.status === 'Successful'
    );
  }, [activeAppointment, allPayments]);

  const rtoMeta = useMemo(() => {
    if (!activeAppointment) return null;
    return findRtoMetadata(activeAppointment.rtoCode, linkedApp?.stateCode);
  }, [activeAppointment, linkedApp?.stateCode]);

  const checklistItems = useMemo(() => {
    if (!activeAppointment) return [];
    return buildVisitChecklist(
      activeAppointment,
      linkedApp,
      docReadiness,
      hasSuccessfulPayment,
      language
    );
  }, [activeAppointment, linkedApp, docReadiness, hasSuccessfulPayment, language]);

  const completedMap = activeAppointment ? visitChecklists[activeAppointment.id] || {} : {};
  const summary = useMemo(
    () => computeVisitReadiness(checklistItems, completedMap),
    [checklistItems, completedMap]
  );

  const timelineSteps = useMemo(() => {
    if (!activeAppointment) return [];
    return buildVisitTimeline(linkedApp, activeAppointment, docReadiness, summary, language);
  }, [linkedApp, activeAppointment, docReadiness, summary, language]);

  const statusTone =
    summary.status === 'Ready for Visit'
      ? 'bg-[#e7f2e5] text-[#2d522b] border-[#3e6b3b]/30'
      : summary.status === 'Almost Ready'
        ? 'bg-[#fcf3e2] text-[#6d4512] border-[#b57a2e]/35'
        : summary.status === 'Preparation in Progress'
          ? 'bg-beige/75 text-espresso border-latte/60'
          : 'bg-cream text-espresso-muted border-beige-deep';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTxt = () => {
    if (!activeAppointment) return;
    const lines = [
      'DriveEase — RTO Visit Preparation Checklist',
      'NOTE: Verify illustrative items against official Parivahan / State Transport guidance.',
      '--------------------------------------------------------------------',
      `State / UT: ${linkedApp?.stateName || rtoMeta?.state.name || t('rto.unavailable')}`,
      `RTO: ${activeAppointment.rtoCode} — ${activeAppointment.rtoName}`,
      `Office Hours: ${rtoMeta?.rto.hours || t('rto.unavailable')}`,
      `Application Ref: ${linkedApp?.referenceNumber || 'Not linked'}`,
      `Service: ${linkedApp?.serviceName || activeAppointment.purpose}`,
      `Appointment Ref: ${activeAppointment.bookingRef}`,
      `Date & Time: ${activeAppointment.date} · ${activeAppointment.timeSlot}`,
      `Status: ${activeAppointment.status}`,
      `Checklist Status: ${t(`rto.status.${summary.status}`)} (${summary.percent}%)`,
      '',
      'CHECKLIST ITEMS:',
      ...checklistItems.map((item) => {
        const done = completedMap[item.id] ? '[DONE]' : '[PENDING]';
        const req = item.mandatory ? 'Mandatory' : 'Optional';
        const carry = [item.needsOriginal ? 'Original' : '', item.needsCopy ? 'Photocopy' : '']
          .filter(Boolean)
          .join(' + ');
        return `${done} ${item.title} (${req}${carry ? ` · ${carry}` : ''})`;
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DriveEase-RTO-Checklist-${activeAppointment.bookingRef}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeAppointment) {
    return (
      <div className="space-y-8">
        <div className="rounded-[26px] border border-latte/60 bg-cream-light/90 p-7 sm:p-10 shadow-warm-sm space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('rto.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted max-w-2xl leading-relaxed">
            {t('rto.subtitle')}
          </p>
        </div>

        <section className="rounded-[24px] bg-cream-light border border-beige-deep/85 p-8 sm:p-12 text-center shadow-warm-sm space-y-4">
          <span className="h-14 w-14 rounded-2xl bg-beige/80 text-coffee flex items-center justify-center mx-auto">
            <ClipboardCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-espresso">
            {t('rto.emptyTitle')}
          </h2>
          <p className="text-sm text-espresso-muted max-w-md mx-auto leading-relaxed">
            {t('rto.emptyDesc')}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('appointments')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm cursor-pointer"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{t('rto.emptyCta')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('documents')}
              className="px-5 py-3 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
            >
              {t('home.checkDocuments')}
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8 print-sheet-wrapper">
      {/* Print-only Branding Header */}
      <div className="print-only pb-4 mb-4 border-b border-latte/60">
        <div className="flex items-center justify-between gap-4">
          <BrandLogo size="md" />
          <div className="text-right text-xs text-espresso-muted">
            <p className="font-semibold text-espresso">{t('rto.title')}</p>
            <p>Ref: {activeAppointment.bookingRef}</p>
          </div>
        </div>
      </div>

      {/* Header Banner */}
      <div className="rounded-[26px] border border-latte/60 bg-cream-light/90 p-6 sm:p-8 lg:p-10 shadow-warm-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6 no-print">
        <div className="space-y-2.5 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('rto.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed">
            {t('rto.subtitle')}
          </p>
          {activeAppointments.length > 1 && (
            <label className="inline-flex flex-col gap-1 pt-2 text-xs font-medium text-espresso-muted">
              <span>Selected appointment</span>
              <select
                value={activeAppointment.id}
                onChange={(e) => setSelectedAptId(e.target.value)}
                className="rounded-xl bg-cream border border-latte px-3.5 py-2 text-sm text-espresso focus:outline-coffee"
              >
                {activeAppointments.map((apt) => (
                  <option key={apt.id} value={apt.id}>
                    {apt.date} · {apt.rtoCode} · {apt.purpose}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{t('common.printChecklist')}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-coffee" aria-hidden="true" />
            <span>.TXT</span>
          </button>
        </div>
      </div>

      {/* Personalized RTO & Appointment Card */}
      <section className="rounded-[24px] bg-cream-light border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm print-sheet space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-beige-deep/70">
          <div>
            <p className="text-xs font-medium text-coffee uppercase tracking-wider">
              {t('rto.verifiedDetails')}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-espresso">
              {activeAppointment.rtoCode} — {activeAppointment.rtoName}
            </h2>
            <p className="text-sm text-espresso-muted mt-0.5">
              {linkedApp?.stateName || rtoMeta?.state.name || t('rto.unavailable')}
              {rtoMeta?.rto.city ? ` · ${rtoMeta.rto.city}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusIndicator status={`${activeAppointment.status}${activeAppointment.isDemo ? ' (Demo)' : ''}`} />
            <span className={`px-3 py-1 rounded-xl border text-xs font-semibold ${statusTone}`}>
              {t(`rto.status.${summary.status}`)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div className="rounded-xl bg-beige/45 p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-espresso-soft font-medium">
              Appointment Date &amp; Time
            </p>
            <p className="font-semibold text-espresso tabular-nums inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-coffee shrink-0" aria-hidden="true" />
              {activeAppointment.date}
            </p>
            <p className="text-xs text-espresso-muted tabular-nums inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-coffee shrink-0" aria-hidden="true" />
              {activeAppointment.timeSlot} · {activeAppointment.bookingRef}
            </p>
          </div>

          <div className="rounded-xl bg-beige/45 p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-espresso-soft font-medium">
              Service &amp; Reference
            </p>
            <p className="font-semibold text-espresso">
              {linkedApp?.serviceName || activeAppointment.purpose}
            </p>
            <p className="text-xs font-mono text-espresso-muted tabular-nums">
              {linkedApp?.referenceNumber || 'Not linked to an application draft'}
            </p>
          </div>

          <div className="rounded-xl bg-beige/45 p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wide text-espresso-soft font-medium">
              Office Hours (Dataset)
            </p>
            <p className="font-semibold text-espresso">
              {rtoMeta?.rto.hours || t('rto.unavailable')}
            </p>
            <p className="text-xs text-espresso-soft">
              {rtoMeta?.rto.testTrackNote || t('rto.unavailable')}
            </p>
          </div>
        </div>

        {/* Honest Unavailability Notice for address/phone/email */}
        <div className="rounded-xl bg-cream border border-beige-deep/80 px-4 py-3 text-xs text-espresso-muted flex items-start gap-2.5">
          <MapPin className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
          <div className="leading-relaxed">
            <strong className="text-espresso">Exact street address &amp; contact phone/email:</strong>{' '}
            {t('rto.unavailable')}. Only verified dataset fields are displayed above so no office details are invented.
          </div>
        </div>
      </section>

      {/* Readiness Meter + Interactive Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 rounded-[24px] bg-cream-light border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm print-sheet space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-beige-deep/70">
            <div>
              <h2 className="font-display text-2xl font-semibold text-espresso">
                {t('rto.checklistTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-espresso-muted mt-1 tabular-nums">
                {summary.completedCount} / {summary.totalCount} completed · {summary.mandatoryCompleted}/{summary.mandatoryTotal} {t('common.mandatory').toLowerCase()} · {summary.remainingItems.length} {t('rto.remainingCount')}
              </p>
            </div>
            <div className="flex items-center gap-3 no-print">
              <span className="font-display text-3xl font-semibold text-coffee tabular-nums">
                {summary.percent}%
              </span>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-beige-deep text-xs font-medium text-espresso-muted hover:text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('rto.resetChecklist')}</span>
              </button>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-beige overflow-hidden" role="progressbar" aria-valuenow={summary.percent} aria-valuemin={0} aria-valuemax={100}>
            <motion.div
              initial={false}
              animate={{ width: `${summary.percent}%` }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className={`h-full rounded-full ${
                summary.status === 'Ready for Visit'
                  ? 'bg-[#3c5e3a]'
                  : summary.status === 'Almost Ready'
                    ? 'bg-[#b57a2e]'
                    : 'bg-coffee'
              }`}
            />
          </div>

          <div className="rounded-xl bg-beige/60 border border-latte/45 px-4 py-3 text-xs text-espresso-muted flex items-start gap-2.5 leading-relaxed">
            <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
            <span>{t('rto.illustrativeNotice')}</span>
          </div>

          {CATEGORY_ORDER.map((cat) => {
            const catItems = checklistItems.filter((i) => i.category === cat);
            if (catItems.length === 0) return null;
            return (
              <div key={cat} className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-coffee">
                  {t(`rto.cat.${cat}`)}
                </h3>
                <ul className="space-y-2.5">
                  {catItems.map((item) => {
                    const checked = Boolean(completedMap[item.id]);
                    return (
                      <li key={item.id}>
                        <label
                          className={`flex items-start gap-3.5 rounded-2xl border p-4 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#eef4ed]/75 border-[#3c5e3a]/30'
                              : item.linkedDocStatus === 'invalid' || item.linkedDocStatus === 'missing'
                                ? 'bg-[#fbf1ee] border-[#9c4332]/30 hover:border-[#9c4332]/50'
                                : 'bg-cream border-beige-deep/85 hover:border-latte'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleVisitChecklistItem(activeAppointment.id, item.id)}
                            className="mt-1 h-4 w-4 accent-coffee rounded shrink-0 cursor-pointer"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-sm font-semibold ${checked ? 'text-[#2d522b] line-through' : 'text-espresso'}`}>
                                {item.title}
                              </span>
                              <span
                                className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${
                                  item.mandatory
                                    ? 'bg-coffee/12 text-coffee'
                                    : 'bg-beige text-espresso-muted'
                                }`}
                              >
                                {item.mandatory ? t('common.mandatory') : t('common.optional')}
                              </span>
                              {item.needsOriginal && (
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-cream-light border border-beige-deep text-espresso-muted">
                                  {t('common.original')}
                                </span>
                              )}
                              {item.needsCopy && (
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-cream-light border border-beige-deep text-espresso-muted">
                                  {t('common.copy')}
                                </span>
                              )}
                              {item.linkedDocStatus === 'invalid' && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#963d2c]">
                                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                                  Fix online
                                </span>
                              )}
                              {item.linkedDocStatus === 'missing' && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#845324]">
                                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                                  Missing online
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-espresso-muted leading-relaxed">
                              {item.description}
                            </p>
                            <p className="text-[11px] text-espresso-soft">{item.sourceTag}</p>
                          </div>
                          {checked && (
                            <Check className="h-4 w-4 text-[#3c5e3a] shrink-0 mt-1" aria-hidden="true" />
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          {linkedApp && (
            <div className="pt-2 flex flex-wrap gap-3 no-print">
              <button
                type="button"
                onClick={() => navigate('documents', { applicationId: linkedApp.id })}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
              >
                <FileCheck2 className="h-4 w-4 text-coffee" aria-hidden="true" />
                <span>{t('home.checkDocuments')}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('appointments')}
                className="px-4 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
              >
                {t('nav.appointments')}
              </button>
            </div>
          )}
        </section>

        {/* Appointment Preparation Timeline */}
        <section className="lg:col-span-4 rounded-[24px] bg-cream-light border border-beige-deep/85 p-6 shadow-warm-sm print-sheet space-y-5">
          <h2 className="font-display text-2xl font-semibold text-espresso">
            {t('rto.timelineTitle')}
          </h2>
          <ol className="relative space-y-4">
            {timelineSteps.map((st, idx) => {
              const isLast = idx === timelineSteps.length - 1;
              const isDone = st.status === 'Completed';
              const isAction = st.status === 'Action Required';
              const isActive = st.status === 'In Progress';
              return (
                <li key={st.id} className="relative pl-10">
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[13px] top-7 -bottom-4 w-[2px] ${
                        isDone ? 'bg-coffee' : 'bg-beige-deep'
                      }`}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-0.5 h-7 w-7 rounded-full border-2 flex items-center justify-center text-[11px] font-semibold tabular-nums ${
                      isDone
                        ? 'bg-coffee border-coffee text-cream-light'
                        : isAction
                          ? 'bg-[#f8e8e4] border-[#963d2c] text-[#963d2c]'
                          : isActive
                            ? 'bg-cream-light border-caramel text-coffee'
                            : 'bg-cream border-beige-deep text-espresso-soft'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : st.stepNumber}
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-espresso leading-snug">{st.title}</p>
                    <p className="text-xs text-espresso-muted leading-relaxed">{st.description}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset visit checklist?"
        description="This clears your ticked preparation items for this appointment so you can start checking them again."
        confirmLabel={t('common.reset')}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetVisitChecklist(activeAppointment.id);
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}
