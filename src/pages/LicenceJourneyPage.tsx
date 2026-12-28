import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Clock,
  FastForward,
  History,
  Info,
  PlayCircle,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  ASSET_PATHS,
  LICENCE_SERVICES,
  STATES_AND_RTOS,
  buildJourneyStages,
} from '../data/officialData';
import { useApp } from '../context/AppContext';
import {
  buildApplicableMilestones,
  buildApplicationActivityHistory,
  getSmartNextAction,
  getStatusExplanation,
} from '../lib/applicationTracker';
import type { JourneyStage } from '../types/driveease';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

export function LicenceJourneyPage() {
  const {
    allApplications,
    allDocuments,
    allPayments,
    allAppointments,
    activityLog,
    language,
    activeApplication,
    setActiveApplicationId,
    selectedStateCode,
    selectedRtoCode,
    isDemoMode,
    setDemoMode,
    simpleMode,
    advanceDemoStage,
    resetDemoJourney,
    resumeApplication,
    navigate,
    authReady,
    user,
    isDataLoading,
    dataError,
    retryLoadData,
    t,
  } = useApp();

  const [previewServiceId, setPreviewServiceId] = useState<string>('new-driving-preview');
  const [expandedStageId, setExpandedStageId] = useState<string | null>('st-slot');

  const activeState = STATES_AND_RTOS.find((s) => s.code === selectedStateCode) || STATES_AND_RTOS[0];
  const activeRto = activeState.rtos.find((r) => r.code === selectedRtoCode) || activeState.rtos[0];

  const previewService =
    LICENCE_SERVICES.find((s) => s.id === previewServiceId) || LICENCE_SERVICES[1];

  const displayStages: JourneyStage[] = useMemo(() => {
    if (activeApplication && previewServiceId === 'new-driving-preview') {
      return activeApplication.stages;
    }
    return buildJourneyStages(previewService.journeyTemplate, {
      isDemo: false,
      stateName: activeState.name,
      rtoName: activeRto.name,
      isContactless: previewService.isContactlessEligible,
    });
  }, [activeApplication, previewService, previewServiceId, activeState.name, activeRto.name]);

  const completedCount = displayStages.filter((s) => s.status === 'Completed').length;
  const activeCount = displayStages.filter(
    (s) => s.status === 'In Progress' || s.status === 'Action Required'
  ).length;
  const pendingCount = Math.max(0, displayStages.length - completedCount - activeCount);
  const progressPct = displayStages.length ? Math.round((completedCount / displayStages.length) * 100) : 0;
  const canSimulate = Boolean(activeApplication && previewServiceId === 'new-driving-preview');

  const smartAction = useMemo(
    () =>
      canSimulate && activeApplication
        ? getSmartNextAction(activeApplication, allDocuments, allPayments, allAppointments, language)
        : null,
    [canSimulate, activeApplication, allDocuments, allPayments, allAppointments, language]
  );

  const statusExplanation = useMemo(
    () =>
      canSimulate && activeApplication
        ? getStatusExplanation(activeApplication, allDocuments, allPayments, allAppointments, language)
        : null,
    [canSimulate, activeApplication, allDocuments, allPayments, allAppointments, language]
  );

  const applicableMilestones = useMemo(
    () =>
      canSimulate && activeApplication
        ? buildApplicableMilestones(
            activeApplication,
            allDocuments,
            allPayments,
            allAppointments,
            language
          )
        : [],
    [canSimulate, activeApplication, allDocuments, allPayments, allAppointments, language]
  );

  const activityHistory = useMemo(
    () =>
      canSimulate && activeApplication
        ? buildApplicationActivityHistory(
            activeApplication,
            activityLog,
            allDocuments,
            allPayments,
            allAppointments,
            language
          )
        : [],
    [canSimulate, activeApplication, activityLog, allDocuments, allPayments, allAppointments, language]
  );

  useEffect(() => {
    const focusStage =
      displayStages.find((s) => s.status === 'Action Required') ||
      displayStages.find((s) => s.status === 'In Progress') ||
      displayStages[displayStages.length - 1];
    if (focusStage) {
      setExpandedStageId(focusStage.id);
    }
  }, [activeApplication?.id, previewServiceId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isDataLoading) {
    return <CardListSkeleton rows={4} />;
  }

  return (
    <div id="tour-journey" className="space-y-8">
      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {authReady && !user && (
        <AuthPromptCard
          compact
          title="Save your milestone progress across devices"
          description="Sign in with Google to keep your application journey and simulated checkpoints synced."
        />
      )}
      {/* Visual 3D Journey Roadmap Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 overflow-hidden shadow-warm-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('journey.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed max-w-xl">
            {simpleMode ? t('journey.subtitleSimple') : t('journey.subtitle')}
          </p>

          <div className="flex flex-wrap items-end gap-3 pt-1">
            {allApplications.length > 0 && (
              <label className="flex flex-col gap-1.5 text-xs font-medium text-espresso-muted">
                <span>Active Application</span>
                <select
                  value={activeApplication?.id || ''}
                  onChange={(e) => {
                    setActiveApplicationId(e.target.value);
                    setPreviewServiceId('new-driving-preview');
                  }}
                  className="rounded-xl bg-cream border border-latte px-3.5 py-2.5 text-sm text-espresso"
                >
                  {allApplications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.serviceName} ({app.referenceNumber})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="flex flex-col gap-1.5 text-xs font-medium text-espresso-muted">
              <span>Compare Process Flow</span>
              <select
                value={previewServiceId}
                onChange={(e) => setPreviewServiceId(e.target.value)}
                className="rounded-xl bg-cream border border-latte px-3.5 py-2.5 text-sm text-espresso"
              >
                {activeApplication && <option value="new-driving-preview">My Current Application</option>}
                {LICENCE_SERVICES.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    Preview: {svc.shortTitle}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5 h-full min-h-[240px] bg-beige">
          <SafeImage
            src={ASSET_PATHS.roadmap}
            alt="3D isometric elevated cream highway with milestone pins leading to a driving licence card"
            fallbackTitle="Licence Journey"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Progress Overview + Live Demo Simulation Controls */}
      <section className="rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-espresso-soft tabular-nums">
              {canSimulate && activeApplication
                ? `${activeApplication.referenceNumber} · ${activeApplication.stateName} (${activeApplication.rtoCode})`
                : `Process Preview · ${activeState.name} (${activeRto.code})`}
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-espresso">
              {canSimulate && activeApplication ? activeApplication.serviceName : previewService.name}
            </h2>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-espresso-soft">Progress</p>
            <motion.p
              key={progressPct}
              initial={{ scale: 0.9, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              className="font-display text-3xl font-semibold text-coffee tabular-nums"
            >
              {progressPct}%
            </motion.p>
          </div>
        </div>

        <div className="mt-5 h-2.5 w-full rounded-full bg-beige overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-caramel to-coffee"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-espresso-muted tabular-nums">
            <span><strong className="text-[#3c5e3a]">{completedCount}</strong> completed</span>
            <span><strong className="text-[#845324]">{activeCount}</strong> current</span>
            <span><strong className="text-espresso">{pendingCount}</strong> pending</span>
            <span className="text-espresso-soft">({displayStages.length} total)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canSimulate && activeApplication ? (
              <>
                <button
                  type="button"
                  disabled={completedCount >= displayStages.length}
                  onClick={() => advanceDemoStage(activeApplication.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark disabled:opacity-45 transition-colors whitespace-nowrap"
                >
                  <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Simulate Next Stage</span>
                </button>
                <button
                  type="button"
                  onClick={() => resetDemoJourney(activeApplication.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-latte text-xs font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </>
            ) : !isDemoMode ? (
              <button
                onClick={() => setDemoMode(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors"
              >
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Load Interactive Demo Timeline</span>
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Honest Companion Disclaimer */}
      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          This timeline and the &ldquo;Simulate Next Stage&rdquo; preview button are interactive UX companions — official status records always come from Parivahan / Sarathi.
        </span>
      </div>

      {/* Phase 3: Smart Next Action & 5-part Status Explanation */}
      {smartAction && statusExplanation && activeApplication && (
        <section className="space-y-4">
          <div
            className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              smartAction.urgency === 'high'
                ? 'bg-[#f8e8e4] border-[#e3b7a8] text-[#7c3022]'
                : smartAction.urgency === 'medium'
                  ? 'bg-[#fcf3e2] border-[#e7cd91] text-[#6d4512]'
                  : 'bg-cream-light border-latte/70 text-espresso'
            }`}
          >
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                  {t('tracker.smartNextAction')}
                </p>
                <p className="text-base font-bold mt-0.5">{smartAction.title}</p>
                <p className="text-xs sm:text-sm opacity-90 mt-0.5">{smartAction.description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                smartAction.actionPage === 'apply'
                  ? resumeApplication(activeApplication.id)
                  : navigate(smartAction.actionPage, { applicationId: activeApplication.id })
              }
              className="rounded-xl bg-espresso px-4 py-2.5 text-xs sm:text-sm font-semibold text-cream-light hover:opacity-90 transition-opacity shrink-0 self-start sm:self-center whitespace-nowrap"
            >
              {smartAction.actionLabel}
            </button>
          </div>

          <div className="rounded-[22px] border border-beige-deep/85 bg-cream-light/95 p-5 sm:p-6 space-y-4 shadow-warm-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-espresso">
                {t('tracker.statusExplanation')} — {statusExplanation.statusLabel}
              </h3>
              <span className="text-[11px] font-medium text-espresso-soft">
                {t('tracker.demoNotice')}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="rounded-xl bg-beige/45 p-3.5">
                <p className="font-semibold text-espresso">{t('tracker.whatItMeans')}</p>
                <p className="mt-1 text-espresso-muted leading-relaxed">{statusExplanation.meaning}</p>
              </div>
              <div className="rounded-xl bg-beige/45 p-3.5">
                <p className="font-semibold text-espresso">{t('tracker.whatHappened')}</p>
                <p className="mt-1 text-espresso-muted leading-relaxed">{statusExplanation.whatHappened}</p>
              </div>
              <div className="rounded-xl bg-beige/45 p-3.5">
                <p className="font-semibold text-espresso">{t('tracker.whatIsHappening')}</p>
                <p className="mt-1 text-espresso-muted leading-relaxed">{statusExplanation.whatIsHappening}</p>
              </div>
              <div className="rounded-xl bg-beige/45 p-3.5">
                <p className="font-semibold text-espresso">{t('tracker.actionRequired')}</p>
                <p className={`mt-1 font-semibold ${statusExplanation.citizenActionRequired ? 'text-[#8B3B24]' : 'text-[#2F5B31]'}`}>
                  {statusExplanation.citizenActionRequired ? t('tracker.yes') : t('tracker.no')}
                </p>
              </div>
              <div className="rounded-xl bg-beige/45 p-3.5 sm:col-span-2">
                <p className="font-semibold text-espresso">{t('tracker.nextExpected')}</p>
                <p className="mt-1 text-espresso-muted leading-relaxed">{statusExplanation.nextExpectedStep}</p>
              </div>
            </div>
          </div>

          {applicableMilestones.length > 0 && (
            <div className="rounded-[22px] border border-beige-deep/85 bg-cream-light/95 p-5 sm:p-6 space-y-4 shadow-warm-sm">
              <h3 className="font-display text-lg font-semibold text-espresso">
                {t('tracker.milestonesTitle')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {applicableMilestones.map((ms) => (
                  <div
                    key={ms.id}
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      ms.status === 'Completed'
                        ? 'border-[#b7d3b0] bg-[#f3f8f1]'
                        : ms.status === 'Action Required'
                          ? 'border-[#e3b7a8] bg-[#fdf2ee]'
                          : ms.status === 'In Progress'
                            ? 'border-[#e7cd91] bg-[#fff9ec]'
                            : 'border-beige-deep bg-cream'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-espresso-soft">
                        Step {ms.stepNumber}
                      </span>
                      <StatusIndicator status={ms.status} />
                    </div>
                    <p className="text-sm font-semibold text-espresso">{ms.title}</p>
                    <p className="text-xs text-espresso-muted leading-relaxed">{ms.explanation}</p>
                    {ms.actionPage && ms.actionLabel && (
                      <button
                        type="button"
                        onClick={() =>
                          ms.actionPage === 'apply'
                            ? resumeApplication(activeApplication.id)
                            : navigate(ms.actionPage!, { applicationId: activeApplication.id })
                        }
                        className="pt-1 text-xs font-semibold text-coffee hover:underline"
                      >
                        {ms.actionLabel} →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activityHistory.length > 0 && (
            <div className="rounded-[22px] border border-beige-deep/85 bg-cream-light/95 p-5 sm:p-6 space-y-4 shadow-warm-sm">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-espresso">
                <History className="h-4 w-4 text-coffee" aria-hidden="true" />
                {t('tracker.activityHistory')}
              </h3>
              <ol className="space-y-2">
                {activityHistory.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-beige/40 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-espresso">{ev.title}</p>
                      <p className="text-espresso-muted mt-0.5">{ev.description}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[11px] text-espresso-soft tabular-nums">{ev.timestamp}</span>
                      {ev.actionPage && ev.actionLabel && (
                        <button
                          type="button"
                          onClick={() =>
                            ev.actionPage === 'apply'
                              ? resumeApplication(activeApplication.id)
                              : navigate(ev.actionPage!, { applicationId: activeApplication.id })
                          }
                          className="text-[11px] font-semibold text-coffee hover:underline"
                        >
                          {ev.actionLabel}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      {/* Responsive Interactive Vertical Timeline */}
      <ol className="relative space-y-4">
        {displayStages.map((stage, idx) => {
          const isExpanded = expandedStageId === stage.id;
          const isCompleted = stage.status === 'Completed';
          const isInProgress = stage.status === 'In Progress';
          const isAction = stage.status === 'Action Required';
          const isLast = idx === displayStages.length - 1;

          return (
            <motion.li layout key={stage.id} className="relative pl-12 sm:pl-14">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[18px] sm:left-[21px] top-10 -bottom-6 w-[2.5px] transition-colors duration-300 ${
                    isCompleted ? 'bg-coffee' : 'bg-beige-deep'
                  }`}
                />
              )}

              <span
                aria-hidden="true"
                className={`absolute left-0 top-5 h-9 w-9 sm:h-11 sm:w-11 rounded-full flex items-center justify-center border-2 transition-all duration-300 tabular-nums text-xs sm:text-sm font-semibold ${
                  isCompleted
                    ? 'bg-coffee border-coffee text-cream-light'
                    : isInProgress
                    ? 'bg-cream-light border-caramel text-coffee animate-halo-breathe'
                    : isAction
                    ? 'bg-[#f8e8e4] border-[#963d2c] text-[#963d2c]'
                    : 'bg-cream border-beige-deep text-espresso-soft'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : isInProgress ? (
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : isAction ? (
                  <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                ) : (
                  stage.stepNumber
                )}
              </span>

              <div
                className={`rounded-[20px] border transition-all ${
                  isExpanded
                    ? 'bg-cream-light border-latte shadow-warm-md'
                    : 'bg-cream-light/95 border-beige-deep/85 hover:border-latte/80 doc-stack-card'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedStageId(isExpanded ? null : stage.id)}
                  className="w-full p-5 sm:p-6 flex items-start justify-between gap-4 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-lg sm:text-xl font-semibold text-espresso">
                        {stage.stepNumber}. {stage.title}
                      </h3>
                      <StatusIndicator status={stage.status} />
                    </div>
                    <p className="mt-1.5 text-sm text-espresso-muted leading-relaxed">
                      {stage.shortExplanation}
                    </p>
                    <p className="mt-2 text-xs text-espresso-soft tabular-nums">
                      Responsible: {stage.responsibleParty}
                      {stage.lastUpdated ? ` · Updated ${stage.lastUpdated}` : ''}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-espresso-soft shrink-0 mt-1 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-coffee' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-beige-deep/65 space-y-4 text-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-beige/55 px-4 py-3">
                          <div className="flex items-start gap-2.5">
                            <UserCheck className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                            <div>
                              <p className="text-xs font-semibold text-espresso">Next required action</p>
                              <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">{stage.nextAction}</p>
                            </div>
                          </div>

                          {stage.id === 'st-docs' && (
                            <button
                              onClick={() => navigate('documents')}
                              className="text-xs font-medium text-coffee hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
                            >
                              Open Documents
                            </button>
                          )}
                          {stage.id === 'st-payment' && (
                            <button
                              onClick={() => navigate('payments')}
                              className="text-xs font-medium text-coffee hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
                            >
                              Open Payments
                            </button>
                          )}
                          {stage.id === 'st-slot' && (
                            <button
                              onClick={() => navigate('appointments')}
                              className="text-xs font-medium text-coffee hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
                            >
                              Open Appointments
                            </button>
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-espresso mb-2">Helpful instructions</p>
                          <ul className="space-y-1.5 text-xs sm:text-sm text-espresso-muted">
                            {stage.instructions.map((ins) => (
                              <li key={ins} className="flex items-start gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-caramel mt-2 shrink-0" aria-hidden="true" />
                                <span>{ins}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
