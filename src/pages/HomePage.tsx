import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  CreditCard,
  FileText,
  FolderOpen,
  HelpCircle,
  PlayCircle,
  Route,
} from 'lucide-react';
import { ASSET_PATHS, FAQS, STATES_AND_RTOS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import { buildVisitChecklist, computeVisitReadiness } from '../lib/rtoVisitChecklist';
import { DrivingLicence3DCard } from '../components/ui/DrivingLicence3DCard';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { TiltCard } from '../components/ui/TiltCard';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { DashboardSkeleton } from '../components/ui/SkeletonCards';
import { DocumentReadinessPanel } from '../components/documents/DocumentReadinessPanel';
import { RecoveryBanner } from '../components/recovery/RecoveryBanner';

const PATH_FINDER_OPTIONS = [
  {
    id: 'first-time',
    label: 'I am a first-time driver',
    title: 'Start with a Learner’s Licence',
    detail: 'Apply online, review traffic signs, complete your knowledge test (Aadhaar e-KYC available in eligible states), and practise safely for 30 days.',
    duration: 'Valid 6 months · Upgrade after 30 days',
    cta: 'Open Learner’s Flow',
    target: 'apply' as const,
    serviceId: 'new-ll',
  },
  {
    id: 'have-ll',
    label: 'I already have a Learner’s Licence',
    title: 'Upgrade to a Permanent Driving Licence',
    detail: 'Confirm 30 days have passed since your Learner’s Licence issue date, review test-track documents, and prepare for your practical driving test.',
    duration: 'Requires RTO practical skill test',
    cta: 'Apply for Permanent DL',
    target: 'apply' as const,
    serviceId: 'new-dl',
  },
  {
    id: 'existing-dl',
    label: 'I need to renew or update my licence',
    title: 'Manage Your Existing Licence',
    detail: 'Renew an expiring card, replace a lost or damaged licence, update your home address, or request an International Driving Permit.',
    duration: 'Often contactless for eligible non-transport updates',
    cta: 'Browse Update Services',
    target: 'services' as const,
    category: 'renewal' as const,
  },
];

export function HomePage() {
  const {
    navigate,
    simpleMode,
    isDemoMode,
    setDemoMode,
    allApplications,
    allDocuments,
    allPayments,
    allAppointments,
    activeApplication,
    selectedStateCode,
    selectedRtoCode,
    replayTour,
    authReady,
    user,
    userProfile,
    isDataLoading,
    dataError,
    retryLoadData,
    interruptedDraft,
    dismissInterruptedNotice,
    resumeApplication,
    getReadinessForApplication,
    visitChecklists,
    language,
    t,
  } = useApp();

  const [selectedPathId, setSelectedPathId] = useState(PATH_FINDER_OPTIONS[0].id);
  const activePath = PATH_FINDER_OPTIONS.find((p) => p.id === selectedPathId) || PATH_FINDER_OPTIONS[0];

  const currentState = STATES_AND_RTOS.find((s) => s.code === selectedStateCode) || STATES_AND_RTOS[0];
  const currentRto = currentState.rtos.find((r) => r.code === selectedRtoCode) || currentState.rtos[0];

  const pendingDocsCount = allDocuments.filter(
    (d) => d.status === 'Not Uploaded' || d.status === 'Action Required'
  ).length;
  const actionRequiredDocsCount = allDocuments.filter((d) => d.status === 'Action Required').length;
  const upcomingAppointments = allAppointments.filter(
    (a) => a.status === 'Confirmed' || a.status === 'Rescheduled' || a.status === 'Pending Slot'
  );
  const nextAppointment = upcomingAppointments[0] || null;
  const nextAptApp = nextAppointment
    ? allApplications.find((a) => a.id === nextAppointment.applicationId) || activeApplication
    : null;
  const nextVisitSummary = nextAppointment
    ? computeVisitReadiness(
        buildVisitChecklist(
          nextAppointment,
          nextAptApp,
          nextAptApp ? getReadinessForApplication(nextAptApp.id) : null,
          nextAptApp
            ? allPayments.some((p) => p.applicationId === nextAptApp.id && p.status === 'Successful')
            : false,
          language
        ),
        visitChecklists[nextAppointment.id] || {}
      )
    : null;
  const totalAppsCount = allApplications.length;
  const completedAppsCount = allApplications.filter(
    (a) => a.status === 'Completed (Demo)' || a.stages.every((s) => s.status === 'Completed')
  ).length;
  const actionRequiredAppsCount = allApplications.filter((a) => a.status === 'Action Required (Demo)').length;
  const draftAppsCount = allApplications.filter((a) => a.status === 'Draft').length;
  const activeAppsCount = Math.max(
    0,
    totalAppsCount - completedAppsCount - draftAppsCount - actionRequiredAppsCount
  );
  const pendingActionsCount = actionRequiredDocsCount + actionRequiredAppsCount + draftAppsCount;

  const statusBreakdown = [
    { label: 'Active / In Review', count: activeAppsCount, color: 'bg-caramel' },
    { label: 'Action Required', count: actionRequiredAppsCount, color: 'bg-[#9c4332]' },
    { label: 'Drafts', count: draftAppsCount, color: 'bg-latte' },
    { label: 'Completed', count: completedAppsCount, color: 'bg-[#4a6b48]' },
  ];

  const recentActivity = [
    ...allApplications.slice(0, 3).map((app) => ({
      id: `act-app-${app.id}`,
      date: app.updatedAt,
      title: app.serviceName,
      meta: `${app.referenceNumber} · ${app.status}`,
      page: app.status === 'Draft' ? ('apply' as const) : ('applications' as const),
      icon: FileText,
    })),
    ...upcomingAppointments.slice(0, 1).map((apt) => ({
      id: `act-apt-${apt.id}`,
      date: apt.date,
      title: `Upcoming: ${apt.purpose}`,
      meta: `${apt.rtoCode} · ${apt.timeSlot}${apt.isDemo ? ' · Demo' : ''}`,
      page: 'appointments' as const,
      icon: Calendar,
    })),
    ...allPayments.slice(0, 1).map((pay) => ({
      id: `act-pay-${pay.id}`,
      date: pay.date,
      title: `Payment ${pay.status}: ₹${pay.totalAmount}`,
      meta: `${pay.referenceNumber}${pay.isDemo ? ' · Demo Data' : ''}`,
      page: 'payments' as const,
      icon: CreditCard,
    })),
  ].slice(0, 5);

  const completedStages = activeApplication
    ? activeApplication.stages.filter((s) => s.status === 'Completed').length
    : 0;
  const totalStages = activeApplication ? activeApplication.stages.length : 0;

  const displayHolderName =
    activeApplication?.formData.fullName ||
    userProfile.fullName ||
    user?.displayName ||
    'Sample Citizen';

  if (isDataLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-12 lg:space-y-14">
      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {interruptedDraft && (
        <RecoveryBanner
          application={interruptedDraft}
          onResume={() => resumeApplication(interruptedDraft.id)}
          onDismiss={dismissInterruptedNotice}
        />
      )}

      {authReady && !user && (
        <AuthPromptCard
          compact
          title="Save drafts & sync your DriveEase workspace"
          description="Sign in with Google to persist your applications, document checklist, tour progress, and demo previews across devices."
        />
      )}

      {/* Interactive Hero with Live 3D Driving Licence Smart Card */}
      <section
        id="tour-home"
        className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center rounded-[28px] border border-latte/65 p-7 sm:p-10 lg:p-12 overflow-hidden shadow-warm-md"
        style={{
          background:
            'linear-gradient(135deg, rgba(251,248,241,0.94) 0%, rgba(232,220,195,0.82) 55%, rgba(214,176,140,0.45) 100%)',
        }}
      >
        {/* Subtle hero radial shimmer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full blur-[70px] opacity-50"
          style={{ background: 'radial-gradient(circle, #fbf8f1 0%, transparent 70%)' }}
        />

        <div className="relative lg:col-span-6">
          <p className="text-xs font-medium text-espresso-soft tracking-wide">
            {currentState.name} · {currentRto.code} ({currentRto.city})
          </p>

          <h1 className="mt-4 font-display text-[32px] sm:text-[42px] lg:text-[48px] font-semibold text-espresso leading-[1.1] tracking-tight [text-wrap:balance]">
            {t('home.heroTitle')}
          </h1>

          <p className="mt-4 text-base sm:text-[17px] text-espresso-muted leading-relaxed max-w-xl">
            {simpleMode ? t('home.heroSubtitleSimple') : t('home.heroSubtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              onClick={() => navigate('services')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-all duration-150 shadow-warm-sm active:scale-[0.98] whitespace-nowrap"
            >
              <span>{t('home.exploreServices')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {!isDemoMode ? (
              <button
                onClick={() => setDemoMode(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cream-light/85 border border-latte text-espresso text-sm font-medium hover:bg-cream-light transition-colors whitespace-nowrap"
              >
                <PlayCircle className="h-4 w-4 text-coffee" aria-hidden="true" />
                <span>{t('home.exploreDemo')}</span>
              </button>
            ) : (
              <button
                onClick={() => navigate('journey')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cream-light/85 border border-latte text-espresso text-sm font-medium hover:bg-cream-light transition-colors whitespace-nowrap"
              >
                <Route className="h-4 w-4 text-coffee" aria-hidden="true" />
                <span>{t('home.viewDemoJourney')}</span>
              </button>
            )}
          </div>

          <p className="mt-6 text-xs text-espresso-soft simple-hide">
            Don&apos;t change the service. Improve the experience of using it.
          </p>
        </div>

        {/* Interactive 3D Flippable Driving Licence Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative lg:col-span-6 flex items-center justify-center py-2"
        >
          <DrivingLicence3DCard
            holderName={displayHolderName}
            rtoCode={activeApplication?.rtoCode || currentRto.code}
            stateName={activeApplication?.stateName || currentState.name}
            vehicleClasses={activeApplication?.formData.vehicleClasses || ['MCWG', 'LMV']}
            bloodGroup={activeApplication?.formData.bloodGroup || 'O+'}
            referenceNumber={activeApplication?.referenceNumber || 'DE-PREVIEW-2026'}
            statusLabel={activeApplication ? (activeApplication.isDemo ? 'DEMO SAMPLE' : 'DRAFT PREVIEW') : 'SAMPLE CARD'}
          />
        </motion.div>
      </section>

      {/* Prominent RTO Visit Preparation Assistant Card */}
      <section
        aria-labelledby="rto-prep-heading"
        className="rounded-[24px] border border-latte/75 p-6 sm:p-8 shadow-warm-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        style={{
          background:
            'linear-gradient(125deg, rgba(252,249,243,0.96) 0%, rgba(232,220,195,0.72) 100%)',
        }}
      >
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="h-12 w-12 rounded-2xl bg-coffee text-cream-light flex items-center justify-center shrink-0 shadow-warm-sm">
            <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="rto-prep-heading" className="font-display text-2xl font-semibold text-espresso">
                {t('home.rtoCardTitle')}
              </h2>
              {nextVisitSummary && (
                <span className="px-2.5 py-0.5 rounded-lg bg-cream-light border border-latte/70 text-[11px] font-semibold text-coffee tabular-nums">
                  {nextVisitSummary.percent}% · {t(`rto.status.${nextVisitSummary.status}`)}
                </span>
              )}
            </div>
            <p className="text-sm text-espresso-muted leading-relaxed">
              {nextAppointment ? t('home.rtoCardDescUpcoming') : t('home.rtoCardDescEmpty')}
            </p>
            {nextAppointment && (
              <p className="text-xs text-espresso-soft font-medium tabular-nums pt-0.5">
                {nextAppointment.date} · {nextAppointment.timeSlot} · {nextAppointment.rtoCode} — {nextAppointment.rtoName}
              </p>
            )}
          </div>
        </div>
        <button
          onClick={() => navigate('rto-assistant')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm whitespace-nowrap shrink-0 self-start lg:self-center"
        >
          <span>{t('home.rtoCardCta')}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {/* Phase 3: Smart Eligibility & Service Finder Card */}
      <section
        aria-labelledby="service-finder-heading"
        className="rounded-[24px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        <div className="flex items-start gap-4 max-w-2xl">
          <div className="h-12 w-12 rounded-2xl bg-beige text-coffee border border-latte/70 flex items-center justify-center shrink-0">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h2 id="service-finder-heading" className="font-display text-2xl font-semibold text-espresso">
              {t('finder.homeCardTitle')}
            </h2>
            <p className="text-sm text-espresso-muted leading-relaxed">
              {t('finder.homeCardDesc')}
            </p>
          </div>
        </div>
        <button
          onClick={() => navigate('service-finder')}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-espresso text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm whitespace-nowrap shrink-0 self-start lg:self-center"
        >
          <span>{t('finder.homeCardCta')}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>

      {/* Interactive Path Finder Simulation */}
      <section className="rounded-[24px] bg-cream-light/90 backdrop-blur-sm border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-beige-deep/70">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-espresso">
              Not sure where to start?
            </h2>
            <p className="mt-1 text-sm text-espresso-muted">
              Choose your situation to preview the right driving licence pathway immediately.
            </p>
          </div>
          <button
            onClick={replayTour}
            className="text-xs font-medium text-coffee hover:text-espresso underline underline-offset-4 whitespace-nowrap self-start md:self-auto simple-hide"
          >
            Take guided tour again
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {PATH_FINDER_OPTIONS.map((opt) => {
            const active = opt.id === selectedPathId;
            return (
              <button
                key={opt.id}
                onClick={() => setSelectedPathId(opt.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-coffee text-cream-light shadow-warm-sm'
                    : 'bg-beige/55 text-espresso-muted hover:text-espresso hover:bg-beige'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activePath.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 rounded-2xl bg-beige/45 border border-latte/45 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
          >
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-medium text-coffee">{activePath.duration}</p>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-espresso">
                {activePath.title}
              </h3>
              <p className="text-sm text-espresso-muted leading-relaxed">{activePath.detail}</p>
            </div>
            <button
              onClick={() =>
                activePath.target === 'apply'
                  ? navigate('apply', { serviceId: activePath.serviceId })
                  : navigate('services', { category: activePath.category })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap shrink-0 self-start sm:self-center shadow-warm-sm"
            >
              <span>{activePath.cta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Three Prominent 3D Action Cards with Relevant Driving-Licence 3D Renders */}
      <section aria-labelledby="quick-start-heading">
        <div className="mb-6">
          <h2 id="quick-start-heading" className="font-display text-2xl sm:text-3xl font-semibold text-espresso">
            Core licence services
          </h2>
          <p className="mt-1 text-sm text-espresso-muted">
            Interactive cards tailored to each stage of your licensing experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <TiltCard
            onClick={() => navigate('apply', { serviceId: 'new-ll' })}
            className="group cursor-pointer rounded-[22px] bg-cream-light/95 border border-beige-deep/85 overflow-hidden doc-stack-card flex flex-col"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-beige">
              <SafeImage
                src={ASSET_PATHS.roadSigns}
                alt="3D illustration of traffic safety road signs, rulebook, and brown steering wheel"
                fallbackTitle="Learner's Licence"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="font-display text-xl font-semibold text-espresso">
                Get a Learner&apos;s Licence
              </h3>
              <p className="mt-2 text-sm text-espresso-muted leading-relaxed flex-1">
                {simpleMode
                  ? 'Start here if this is your very first time applying for a driving licence.'
                  : 'For first-time drivers aged 16+ or 18+. Learn traffic signs, check proofs, and begin your guided form.'}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-coffee group-hover:gap-2.5 transition-all">
                <span>Start Learner&apos;s Flow</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </TiltCard>

          <TiltCard
            onClick={() => navigate('apply', { serviceId: 'new-dl' })}
            className="group cursor-pointer rounded-[22px] bg-cream-light/95 border border-beige-deep/85 overflow-hidden doc-stack-card flex flex-col"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-beige">
              <SafeImage
                src={ASSET_PATHS.roadTest}
                alt="3D isometric driving test track with car, scooter, cones, and lane markings"
                fallbackTitle="Driving Licence"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="font-display text-xl font-semibold text-espresso">
                Apply for a Driving Licence
              </h3>
              <p className="mt-2 text-sm text-espresso-muted leading-relaxed flex-1">
                {simpleMode
                  ? 'Upgrade your Learner’s Licence to a permanent licence after 30 days.'
                  : 'Already hold a valid Learner’s Licence for 30+ days? Prepare for the practical test track and permanent card.'}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-coffee group-hover:gap-2.5 transition-all">
                <span>Apply for Permanent DL</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </TiltCard>

          <TiltCard
            onClick={() => navigate('services', { category: 'renewal' })}
            className="group cursor-pointer rounded-[22px] bg-cream-light/95 border border-beige-deep/85 overflow-hidden doc-stack-card flex flex-col"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-beige">
              <SafeImage
                src={ASSET_PATHS.dlCard}
                alt="3D mockup of a smart driving licence card floating above a curved cream road"
                fallbackTitle="Manage Licence"
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
            </div>
            <div className="p-6 flex flex-col flex-1">
              <h3 className="font-display text-xl font-semibold text-espresso">
                Manage My Licence
              </h3>
              <p className="mt-2 text-sm text-espresso-muted leading-relaxed flex-1">
                {simpleMode
                  ? 'Renew an old licence, replace a lost card, or change your home address.'
                  : 'Renew an expiring licence, request a duplicate card, update your residential address, or apply for an IDP.'}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-coffee group-hover:gap-2.5 transition-all">
                <span>Browse Services</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </TiltCard>
        </div>
      </section>

      {/* Workspace KPI Summary, Status Chart & Recent Activity */}
      <section className="space-y-5" aria-labelledby="workspace-overview-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="workspace-overview-heading" className="font-display text-2xl sm:text-3xl font-semibold text-espresso">
              {isDemoMode ? `${t('nav.demoWorkspace')} · ${t('home.workspaceOverview')}` : t('home.workspaceOverview')}
            </h2>
            <p className="mt-1 text-sm text-espresso-muted">
              {isDemoMode
                ? 'Live summary across connected sample applications, documents, payments, and appointments (DEMO DATA).'
                : 'A live snapshot of your saved applications, documents, and scheduled visits.'}
            </p>
          </div>
          {!isDemoMode && totalAppsCount === 0 && (
            <button
              onClick={() => setDemoMode(true)}
              className="text-xs font-medium text-coffee hover:text-espresso underline underline-offset-4 whitespace-nowrap"
            >
              Load sample data
            </button>
          )}
        </div>

        {/* 5 KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {[
            { label: 'Total Applications', value: totalAppsCount, icon: FileText, onClick: () => navigate('applications') },
            { label: 'Active', value: activeAppsCount, icon: Clock, onClick: () => navigate('applications') },
            { label: 'Completed', value: completedAppsCount, icon: CheckCircle2, onClick: () => navigate('applications') },
            { label: 'Pending Actions', value: pendingActionsCount, icon: FolderOpen, onClick: () => navigate('documents') },
            { label: 'Upcoming Slots', value: upcomingAppointments.length, icon: Calendar, onClick: () => navigate('appointments') },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className="text-left rounded-2xl bg-cream-light/95 border border-beige-deep/85 p-4 sm:p-5 hover:border-latte hover:-translate-y-0.5 transition-all shadow-warm-sm"
              >
                <div className="flex items-center justify-between gap-2 text-espresso-soft">
                  <span className="text-[11px] font-medium leading-tight">{stat.label}</span>
                  <Icon className="h-4 w-4 text-coffee shrink-0" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-3xl font-semibold text-espresso tabular-nums">
                  {stat.value}
                </p>
              </button>
            );
          })}
        </div>

        {/* Status Summary Bar Chart + Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-6 shadow-warm-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-espresso">Application status summary</h3>
              {isDemoMode && (
                <span className="text-[10px] font-semibold tracking-wider uppercase text-coffee">Demo Data</span>
              )}
            </div>

            {totalAppsCount === 0 ? (
              <p className="text-sm text-espresso-muted leading-relaxed">
                Start an application or enable Demo Workspace to see your live status breakdown chart.
              </p>
            ) : (
              <>
                <div className="h-3.5 w-full rounded-full bg-beige overflow-hidden flex">
                  {statusBreakdown
                    .filter((s) => s.count > 0)
                    .map((s) => (
                      <div
                        key={s.label}
                        className={`${s.color} h-full transition-all duration-300`}
                        style={{ width: `${Math.max(8, Math.round((s.count / totalAppsCount) * 100))}%` }}
                        title={`${s.label}: ${s.count}`}
                      />
                    ))}
                </div>
                <div className="space-y-2.5 pt-1">
                  {statusBreakdown.map((s) => {
                    const pct = totalAppsCount > 0 ? Math.round((s.count / totalAppsCount) * 100) : 0;
                    return (
                      <div key={s.label} className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <span className="inline-flex items-center gap-2 text-espresso-muted">
                          <span className={`h-2.5 w-2.5 rounded-full ${s.color} shrink-0`} />
                          {s.label}
                        </span>
                        <span className="font-mono font-medium text-espresso tabular-nums">
                          {s.count} <span className="text-espresso-soft text-[11px]">({pct}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-7 rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-6 shadow-warm-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-espresso">{t('home.recentActivity')}</h3>
              <button
                type="button"
                onClick={() => navigate('applications')}
                className="text-xs font-medium text-coffee hover:underline whitespace-nowrap"
              >
                View applications
              </button>
            </div>

            {recentActivity.length === 0 ? (
              <p className="text-sm text-espresso-muted">
                No recent updates yet. Explore services or load the Demo Workspace to see connected sample activity.
              </p>
            ) : (
              <div className="divide-y divide-beige-deep/65">
                {recentActivity.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.page)}
                      className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-cream/60 rounded-lg px-2 -mx-2 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-0.5 h-8 w-8 rounded-lg bg-beige/75 flex items-center justify-center text-coffee shrink-0">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-espresso truncate">{item.title}</p>
                          <p className="text-xs text-espresso-soft truncate">{item.meta}</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-espresso-soft tabular-nums shrink-0">
                        {item.date}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Continue Where You Left Off + Workspace Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-beige-deep/70">
            <div>
              <h2 className="font-display text-2xl font-semibold text-espresso">
                {activeApplication ? t('home.continueTitle') : 'Your workspace is ready'}
              </h2>
              <p className="text-sm text-espresso-muted mt-1">
                {activeApplication
                  ? `${activeApplication.referenceNumber} · Updated ${activeApplication.updatedAt}`
                  : 'Start a draft application or open the Demo Workspace to test the live timeline and documents.'}
              </p>
            </div>
            {activeApplication && (
              <button
                onClick={() => navigate('applications')}
                className="text-xs font-medium text-coffee hover:text-espresso underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                View all
              </button>
            )}
          </div>

          {activeApplication ? (
            <div className="mt-6 space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-espresso">{activeApplication.serviceName}</h3>
                    <p className="text-xs text-espresso-soft mt-1">
                      {activeApplication.stateName} · {activeApplication.rtoCode} — {activeApplication.rtoName}
                    </p>
                  </div>
                  <StatusIndicator status={activeApplication.status} />
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-espresso-muted mb-2 tabular-nums">
                    <span>Journey progress</span>
                    <span>
                      {completedStages} of {totalStages} stages completed
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-beige overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ width: `${totalStages ? Math.round((completedStages / totalStages) * 100) : 0}%` }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-caramel to-coffee"
                    />
                  </div>
                </div>

                <DocumentReadinessPanel
                  summary={getReadinessForApplication(activeApplication.id)}
                  serviceName={activeApplication.serviceName}
                  compact
                  actionLabel={
                    activeApplication.status === 'Draft' ? 'Open Checklist' : 'Review Documents'
                  }
                  onActionClick={() => navigate('documents', { applicationId: activeApplication.id })}
                />

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() =>
                      activeApplication.status === 'Draft'
                        ? resumeApplication(activeApplication.id)
                        : navigate('journey', {
                            applicationId: activeApplication.id,
                            serviceId: activeApplication.serviceId,
                          })
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                  >
                    <span>
                      {activeApplication.status === 'Draft'
                        ? t('common.resumeApplication')
                        : t('home.openJourney')}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => navigate('documents', { applicationId: activeApplication.id })}
                    className="px-4 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                  >
                    {t('home.checkDocuments')}
                  </button>
                </div>
              </div>

              {allApplications.length > 1 && (
                <div className="pt-5 border-t border-beige-deep/70">
                  <p className="text-xs font-medium text-espresso-soft mb-3">Recent applications</p>
                  <div className="divide-y divide-beige-deep/60">
                    {allApplications.slice(0, 3).map((app) => (
                      <div key={app.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-espresso truncate">{app.serviceName}</p>
                          <p className="text-xs text-espresso-soft tabular-nums">
                            {app.referenceNumber} · {app.rtoCode}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <StatusIndicator status={app.status} />
                          <button
                            onClick={() => navigate('journey', { applicationId: app.id })}
                            className="text-xs font-medium text-coffee hover:underline whitespace-nowrap"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              <p className="text-sm text-espresso-muted leading-relaxed max-w-md">
                Explore a realistic sample application complete with 3D card preview, document scanning simulation, calendar slots, and interactive milestone timeline.
              </p>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  onClick={() => navigate('apply')}
                  className="px-4 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                >
                  Start New
                </button>
                <button
                  onClick={() => setDemoMode(true)}
                  className="px-4 py-2.5 rounded-xl border border-latte text-espresso text-sm font-medium hover:bg-beige/60 transition-colors whitespace-nowrap"
                >
                  Load Demo
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-[22px] bg-beige/65 backdrop-blur-sm border border-beige-deep/85 p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-espresso">At a glance</h2>

          <div className="divide-y divide-latte/45">
            <button
              onClick={() => navigate('documents')}
              className="w-full py-4 flex items-center justify-between gap-4 text-left hover:translate-x-1 transition-transform"
            >
              <div className="flex items-start gap-3">
                <FolderOpen className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-espresso">Document Centre</p>
                  <p className="text-xs text-espresso-muted mt-0.5 tabular-nums">
                    {allDocuments.length === 0
                      ? 'Prepare checklists & photo specs'
                      : pendingDocsCount > 0
                      ? `${pendingDocsCount} document${pendingDocsCount === 1 ? '' : 's'} need attention`
                      : 'All tracked documents uploaded'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-coffee shrink-0" aria-hidden="true" />
            </button>

            <button
              onClick={() => navigate('appointments')}
              className="w-full py-4 flex items-center justify-between gap-4 text-left hover:translate-x-1 transition-transform"
            >
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-espresso">Upcoming Appointments</p>
                  <p className="text-xs text-espresso-muted mt-0.5 tabular-nums">
                    {upcomingAppointments.length > 0
                      ? `${upcomingAppointments[0].date} · ${upcomingAppointments[0].timeSlot}`
                      : 'Browse interactive calendar slots'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-coffee shrink-0" aria-hidden="true" />
            </button>

            <button
              onClick={() => navigate('payments')}
              className="w-full py-4 flex items-center justify-between gap-4 text-left hover:translate-x-1 transition-transform"
            >
              <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-espresso">Interactive Fee Estimator</p>
                  <p className="text-xs text-espresso-muted mt-0.5">
                    Estimate statutory fees &amp; preview receipts
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-coffee shrink-0" aria-hidden="true" />
            </button>

            <button
              onClick={() => navigate('help')}
              className="w-full py-4 flex items-center justify-between gap-4 text-left hover:translate-x-1 transition-transform"
            >
              <div className="flex items-start gap-3">
                <HelpCircle className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-espresso">Help &amp; Road Signs Practice</p>
                  <p className="text-xs text-espresso-muted mt-0.5">
                    Plain-language FAQs &amp; sign quiz
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-coffee shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Brief FAQ Preview */}
      <section className="rounded-[22px] bg-cream-light/90 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm simple-hide">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-2xl font-semibold text-espresso">Common questions</h2>
          <button
            onClick={() => navigate('help')}
            className="text-sm font-medium text-coffee hover:text-espresso underline underline-offset-4 whitespace-nowrap"
          >
            Browse all FAQs
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-beige-deep/70">
          {FAQS.slice(0, 3).map((faq, idx) => (
            <div key={faq.id} className={idx > 0 ? 'pt-5 md:pt-0 md:pl-6' : ''}>
              <h3 className="text-sm font-semibold text-espresso leading-snug">{faq.question}</h3>
              <p className="mt-2 text-xs sm:text-sm text-espresso-muted leading-relaxed">
                {simpleMode ? faq.simpleAnswer : faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
