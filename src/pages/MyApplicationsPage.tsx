import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  Clock,
  CreditCard,
  Eye,
  FileText,
  FolderOpen,
  History,
  Info,
  PlayCircle,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ASSET_PATHS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import {
  buildApplicationActivityHistory,
  getSmartNextAction,
  getStatusExplanation,
} from '../lib/applicationTracker';
import type { ApplicationRecord } from '../types/driveease';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

type AppFilter = 'all' | 'draft' | 'active' | 'action' | 'completed';

export function MyApplicationsPage() {
  const {
    allApplications,
    allDocuments,
    allPayments,
    allAppointments,
    activityLog,
    language,
    navigate,
    deleteApplication,
    setDemoMode,
    isDemoMode,
    authReady,
    user,
    isDataLoading,
    dataError,
    retryLoadData,
    resumeApplication,
    getReadinessForApplication,
    t,
  } = useApp();

  const [filter, setFilter] = useState<AppFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'status'>('updated');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [detailApp, setDetailApp] = useState<ApplicationRecord | null>(null);
  const [expandedExplainId, setExpandedExplainId] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: allApplications.length,
      draft: allApplications.filter((a) => a.status === 'Draft').length,
      action: allApplications.filter((a) => a.status === 'Action Required (Demo)').length,
      completed: allApplications.filter(
        (a) => a.status === 'Completed (Demo)' || a.stages.every((s) => s.status === 'Completed')
      ).length,
      active: allApplications.filter(
        (a) =>
          a.status !== 'Draft' &&
          a.status !== 'Action Required (Demo)' &&
          a.status !== 'Completed (Demo)' &&
          !a.stages.every((s) => s.status === 'Completed')
      ).length,
    }),
    [allApplications]
  );

  const filtered = useMemo(() => {
    const base = allApplications.filter((a) => {
      const isDone = a.status === 'Completed (Demo)' || a.stages.every((s) => s.status === 'Completed');
      if (filter === 'draft') return a.status === 'Draft';
      if (filter === 'action') return a.status === 'Action Required (Demo)';
      if (filter === 'completed') return isDone;
      if (filter === 'active') return a.status !== 'Draft' && a.status !== 'Action Required (Demo)' && !isDone;
      return true;
    });

    const q = searchQuery.trim().toLowerCase();
    const searched = q
      ? base.filter(
          (a) =>
            a.serviceName.toLowerCase().includes(q) ||
            a.referenceNumber.toLowerCase().includes(q) ||
            a.rtoCode.toLowerCase().includes(q) ||
            a.stateName.toLowerCase().includes(q) ||
            a.status.toLowerCase().includes(q)
        )
      : base;

    return [...searched].sort((a, b) => {
      if (sortBy === 'name') return a.serviceName.localeCompare(b.serviceName);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [allApplications, filter, searchQuery, sortBy]);

  const linkedDocs = detailApp ? allDocuments.filter((d) => d.applicationId === detailApp.id) : [];
  const linkedPayments = detailApp ? allPayments.filter((p) => p.applicationId === detailApp.id) : [];
  const linkedAppointments = detailApp ? allAppointments.filter((apt) => apt.applicationId === detailApp.id) : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('apps.title')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-espresso-muted">
            {t('apps.subtitle')}
          </p>
        </div>

        <button
          onClick={() => navigate('apply')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>{t('apps.newApplication')}</span>
        </button>
      </div>

      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {authReady && !user && (
        <AuthPromptCard
          compact
          title="Keep your drafts across devices"
          description="Sign in with Google to save applications to your private cloud workspace."
        />
      )}

      {/* Filter, Search & Sort Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {([
            { id: 'all', label: `All (${counts.all})` },
            { id: 'active', label: `Active (${counts.active})` },
            { id: 'action', label: `Action Required (${counts.action})` },
            { id: 'draft', label: `Drafts (${counts.draft})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-coffee text-cream-light'
                  : 'bg-cream-light text-espresso-muted border border-beige-deep/70 hover:bg-beige/60 hover:text-espresso'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative flex-1 sm:flex-none">
            <Search className="h-4 w-4 text-espresso-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('apps.searchPlaceholder')}
              aria-label="Search applications"
              className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl bg-cream-light border border-beige-deep/80 text-xs sm:text-sm text-espresso placeholder:text-espresso-soft focus:outline-coffee"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'name' | 'status')}
            aria-label="Sort applications"
            className="rounded-xl bg-cream-light border border-beige-deep/80 px-3 py-2 text-xs sm:text-sm text-espresso focus:outline-coffee"
          >
            <option value="updated">Sort: Recent</option>
            <option value="name">Sort: Service A–Z</option>
            <option value="status">Sort: Status</option>
          </select>
        </div>
      </div>

      {isDataLoading ? (
        <CardListSkeleton rows={3} />
      ) : filtered.length === 0 ? (
        <div className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-8 sm:p-12 text-center shadow-warm-sm">
          <div className="mx-auto mb-6 h-32 w-40 rounded-2xl overflow-hidden bg-beige shadow-warm-sm">
            <SafeImage
              src={ASSET_PATHS.docScan}
              alt="3D illustration of clean identity documents floating above a folder"
              fallbackTitle="No Applications"
              className="h-full w-full object-cover"
            />
          </div>
          <h2 className="font-display text-2xl font-semibold text-espresso">
            {searchQuery || filter !== 'all'
              ? 'No matching applications found'
              : 'No applications in this view yet'}
          </h2>
          <p className="mt-2 text-sm text-espresso-muted max-w-md mx-auto leading-relaxed">
            {searchQuery || filter !== 'all'
              ? 'Try clearing your search keyword or switching back to the All filter.'
              : 'Begin a step-by-step application draft, or turn on the Demo Workspace to explore connected sample applications.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {searchQuery || filter !== 'all' ? (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setFilter('all');
                }}
                className="px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
              >
                Reset Filters
              </button>
            ) : (
              <button
                onClick={() => navigate('apply')}
                className="px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
              >
                Start Guided Application
              </button>
            )}
            {!isDemoMode && (
              <button
                onClick={() => setDemoMode(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
              >
                <PlayCircle className="h-4 w-4 text-coffee" aria-hidden="true" />
                <span>Explore Demo Workspace</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-[22px] bg-cream-light border border-beige-deep/80 overflow-hidden shadow-warm-sm">
          <div className="divide-y divide-beige-deep/75">
            {filtered.map((app) => {
              const completed = app.stages.filter((s) => s.status === 'Completed').length;
              const pct = app.stages.length ? Math.round((completed / app.stages.length) * 100) : 0;
              const readiness = getReadinessForApplication(app.id);
              const appPayments = allPayments.filter((p) => p.applicationId === app.id);
              const hasActiveAppointment = allAppointments.some(
                (apt) => apt.applicationId === app.id && apt.status !== 'Cancelled'
              );
              const latestPayment = appPayments[0];
              const smartAction = getSmartNextAction(
                app,
                allDocuments,
                allPayments,
                allAppointments,
                language
              );
              const explanation = getStatusExplanation(
                app,
                allDocuments,
                allPayments,
                allAppointments,
                language
              );
              const historyEvents = buildApplicationActivityHistory(
                app,
                activityLog,
                allDocuments,
                allPayments,
                allAppointments,
                language
              );
              const isExplainOpen = expandedExplainId === app.id;
              const isHistoryOpen = expandedHistoryId === app.id;

              const readinessBarColor =
                readiness.readinessPct >= 80 && readiness.missingCount === 0 && readiness.invalidCount === 0
                  ? 'bg-[#3e6b3b]'
                  : readiness.invalidCount > 0 || readiness.missingCount > 0
                    ? 'bg-[#a8422d]'
                    : 'bg-[#b57a2e]';

              const urgencyClass =
                smartAction.urgency === 'high'
                  ? 'bg-[#f8e8e4] border-[#e3b7a8] text-[#7c3022]'
                  : smartAction.urgency === 'medium'
                    ? 'bg-[#fcf3e2] border-[#e7cd91] text-[#6d4512]'
                    : 'bg-beige/60 border-beige-deep text-espresso-muted';

              return (
                <div key={app.id} className="p-5 sm:p-6 space-y-4 hover:bg-cream/55 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <button
                      type="button"
                      onClick={() => setDetailApp(app)}
                      className="space-y-2.5 min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-display text-xl font-semibold text-espresso hover:text-coffee transition-colors">
                          {app.serviceName}
                        </h2>
                        <StatusIndicator status={app.status} />
                        {latestPayment && (
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-lg ${
                              latestPayment.status === 'Successful'
                                ? 'bg-[#e7f2e5] text-[#2d522b]'
                                : latestPayment.status === 'Failed'
                                  ? 'bg-[#f8e8e4] text-[#7c3022]'
                                  : 'bg-[#fcf3e2] text-[#6d4512]'
                            }`}
                          >
                            Fee: {latestPayment.status} (Demo)
                          </span>
                        )}
                        {app.isDemo && (
                          <span className="text-[10px] font-semibold tracking-wider uppercase text-coffee">
                            Demo Data
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-espresso-soft tabular-nums">
                        <span className="font-mono">{app.referenceNumber}</span>
                        {' · '}
                        {app.stateName} ({app.rtoCode})
                        {' · '}
                        {t('tracker.created')} {app.createdAt}
                        {' · '}
                        {t('tracker.updated')} {app.updatedAt}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl pt-0.5">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-espresso-muted tabular-nums">
                            <span>Journey ({completed}/{app.stages.length})</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-beige overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-caramel to-coffee transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-espresso-muted tabular-nums">
                            <span>Docs Readiness</span>
                            <span>{readiness.readinessPct}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-beige overflow-hidden">
                            <div
                              className={`h-full rounded-full ${readinessBarColor} transition-all duration-300`}
                              style={{ width: `${readiness.readinessPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => setDetailApp(app)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
                        <span>Details</span>
                      </button>
                      <button
                        onClick={() =>
                          app.status === 'Draft'
                            ? resumeApplication(app.id)
                            : navigate('journey', {
                                applicationId: app.id,
                                serviceId: app.serviceId,
                              })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                      >
                        <span>{app.status === 'Draft' ? t('common.resumeApplication') : t('apps.timeline')}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        onClick={() => navigate('documents', { applicationId: app.id })}
                        className="px-3.5 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                      >
                        {t('apps.documents')}
                      </button>
                      {hasActiveAppointment && (
                        <button
                          onClick={() => navigate('rto-assistant')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-caramel/60 bg-beige/55 text-xs sm:text-sm font-medium text-espresso hover:bg-beige transition-colors whitespace-nowrap"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
                          <span>{t('apps.visitChecklist')}</span>
                        </button>
                      )}
                      <button
                        onClick={() => setDeleteTargetId(app.id)}
                        aria-label={`Remove ${app.serviceName}`}
                        className="p-2 rounded-xl text-espresso-soft hover:text-[#963d2c] hover:bg-[#f8e8e4] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Phase 3: Smart Next Action Bar + Expandable Explain Status / Activity History */}
                  <div className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${urgencyClass}`}>
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Sparkles className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="text-xs leading-relaxed">
                        <p className="font-semibold">
                          {t('tracker.smartNextAction')}: {smartAction.title}
                        </p>
                        <p className="opacity-90 mt-0.5">{smartAction.description}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (smartAction.actionPage === 'apply') {
                            resumeApplication(app.id);
                          } else {
                            navigate(smartAction.actionPage, { applicationId: app.id });
                          }
                        }}
                        className="rounded-lg bg-espresso px-3 py-1.5 text-xs font-semibold text-cream-light hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        {smartAction.actionLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedExplainId(isExplainOpen ? null : app.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-white/70 px-2.5 py-1.5 text-xs font-medium hover:bg-white transition-colors whitespace-nowrap"
                      >
                        <span>{isExplainOpen ? t('tracker.hideExplanation') : t('tracker.viewExplanation')}</span>
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExplainOpen ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(isHistoryOpen ? null : app.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-white/70 px-2.5 py-1.5 text-xs font-medium hover:bg-white transition-colors whitespace-nowrap"
                      >
                        <History className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isHistoryOpen ? t('tracker.hideHistory') : t('tracker.viewHistory')}</span>
                      </button>
                    </div>
                  </div>

                  {isExplainOpen && (
                    <div className="rounded-2xl border border-beige-deep bg-cream p-4 sm:p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-espresso">
                          {t('tracker.statusExplanation')} — {explanation.statusLabel}
                        </h3>
                        <span className="text-[11px] font-medium text-espresso-soft">
                          {t('tracker.demoNotice')}
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                        <div className="rounded-xl bg-beige/45 p-3">
                          <p className="font-semibold text-espresso">{t('tracker.whatItMeans')}</p>
                          <p className="mt-1 text-espresso-muted leading-relaxed">{explanation.meaning}</p>
                        </div>
                        <div className="rounded-xl bg-beige/45 p-3">
                          <p className="font-semibold text-espresso">{t('tracker.whatHappened')}</p>
                          <p className="mt-1 text-espresso-muted leading-relaxed">{explanation.whatHappened}</p>
                        </div>
                        <div className="rounded-xl bg-beige/45 p-3">
                          <p className="font-semibold text-espresso">{t('tracker.whatIsHappening')}</p>
                          <p className="mt-1 text-espresso-muted leading-relaxed">{explanation.whatIsHappening}</p>
                        </div>
                        <div className="rounded-xl bg-beige/45 p-3">
                          <p className="font-semibold text-espresso">{t('tracker.actionRequired')}</p>
                          <p className={`mt-1 font-semibold ${explanation.citizenActionRequired ? 'text-[#8B3B24]' : 'text-[#2F5B31]'}`}>
                            {explanation.citizenActionRequired ? t('tracker.yes') : t('tracker.no')}
                          </p>
                        </div>
                        <div className="rounded-xl bg-beige/45 p-3 sm:col-span-2">
                          <p className="font-semibold text-espresso">{t('tracker.nextExpected')}</p>
                          <p className="mt-1 text-espresso-muted leading-relaxed">{explanation.nextExpectedStep}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {isHistoryOpen && (
                    <div className="rounded-2xl border border-beige-deep bg-cream p-4 sm:p-5 space-y-3">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-espresso">
                        <Clock className="h-4 w-4 text-coffee" aria-hidden="true" />
                        {t('tracker.activityHistory')} ({historyEvents.length})
                      </h3>
                      <ol className="space-y-2.5">
                        {historyEvents.map((ev) => (
                          <li
                            key={ev.id}
                            className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-beige/40 px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-espresso">{ev.title}</p>
                              <p className="text-espresso-muted mt-0.5">{ev.description}</p>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="text-[11px] text-espresso-soft tabular-nums">{ev.timestamp}</span>
                              {ev.actionPage && ev.actionLabel && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    ev.actionPage === 'apply'
                                      ? resumeApplication(app.id)
                                      : navigate(ev.actionPage!, { applicationId: app.id })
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
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5 text-xs text-espresso-soft px-1">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-coffee" aria-hidden="true" />
        <p>
          {user
            ? 'Your drafts and prototype submissions are synced privately to your DriveEase account. Official application status is always governed by Parivahan / Sarathi.'
            : 'Records listed here are stored locally in your browser. Sample Demo Data records stay synchronized across Dashboard, Documents, Payments, Appointments, and Licence Journey.'}
        </p>
      </div>

      {/* Complete Application Detail Modal */}
      {detailApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-detail-title"
        >
          <div onClick={() => setDetailApp(null)} className="absolute inset-0 bg-espresso/45 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[24px] bg-cream-light border border-latte/65 p-6 sm:p-8 shadow-warm-lg space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-beige-deep/70">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs text-espresso-soft">{detailApp.referenceNumber}</span>
                  <StatusIndicator status={detailApp.status} />
                  {detailApp.isDemo && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-coffee">
                      Demo Data
                    </span>
                  )}
                </div>
                <h2 id="app-detail-title" className="font-display text-2xl sm:text-3xl font-semibold text-espresso">
                  {detailApp.serviceName}
                </h2>
                <p className="text-xs sm:text-sm text-espresso-muted">
                  {detailApp.stateName} · {detailApp.rtoCode} — {detailApp.rtoName}
                </p>
              </div>
              <button
                onClick={() => setDetailApp(null)}
                aria-label="Close application details"
                className="p-2 rounded-lg text-espresso-soft hover:bg-beige/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Key details grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-beige/55 p-4 space-y-1">
                <p className="text-[11px] font-medium text-espresso-soft uppercase tracking-wide">Applicant</p>
                <p className="font-semibold text-espresso">{detailApp.formData.fullName || 'Not provided yet'}</p>
                <p className="text-xs text-espresso-muted">{detailApp.formData.email || '—'}</p>
                <p className="text-xs text-espresso-muted">{detailApp.formData.mobile || '—'}</p>
              </div>
              <div className="rounded-xl bg-beige/55 p-4 space-y-1">
                <p className="text-[11px] font-medium text-espresso-soft uppercase tracking-wide">Licence &amp; Dates</p>
                <p className="font-semibold text-espresso">
                  Classes: {detailApp.formData.vehicleClasses.join(', ') || '—'}
                </p>
                <p className="text-xs text-espresso-muted">Applied: {detailApp.createdAt}</p>
                <p className="text-xs text-espresso-muted">Updated: {detailApp.updatedAt}</p>
              </div>
            </div>

            {/* Connected records summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <button
                onClick={() => {
                  const id = detailApp.id;
                  setDetailApp(null);
                  navigate('documents', { applicationId: id });
                }}
                className="rounded-xl border border-beige-deep bg-cream p-3.5 text-left hover:border-latte transition-colors"
              >
                <FolderOpen className="h-4 w-4 text-coffee mb-1.5" aria-hidden="true" />
                <p className="font-semibold text-espresso">
                  {linkedDocs.length} Document{linkedDocs.length === 1 ? '' : 's'} ·{' '}
                  {getReadinessForApplication(detailApp.id).readinessPct}% ready
                </p>
                <p className="text-espresso-soft mt-0.5">Open Document Centre</p>
              </button>
              <button
                onClick={() => {
                  const id = detailApp.id;
                  setDetailApp(null);
                  navigate('payments', { applicationId: id });
                }}
                className="rounded-xl border border-beige-deep bg-cream p-3.5 text-left hover:border-latte transition-colors"
              >
                <CreditCard className="h-4 w-4 text-coffee mb-1.5" aria-hidden="true" />
                <p className="font-semibold text-espresso">
                  {linkedPayments.length} Payment{linkedPayments.length === 1 ? '' : 's'}
                </p>
                <p className="text-espresso-soft mt-0.5">
                  {linkedPayments.some((p) => p.status === 'Failed') &&
                  !linkedPayments.some((p) => p.status === 'Successful')
                    ? 'Payment failed — recover'
                    : 'View fee history'}
                </p>
              </button>
              <button
                onClick={() => {
                  const id = detailApp.id;
                  setDetailApp(null);
                  navigate('appointments', { applicationId: id });
                }}
                className="rounded-xl border border-beige-deep bg-cream p-3.5 text-left hover:border-latte transition-colors"
              >
                <Calendar className="h-4 w-4 text-coffee mb-1.5" aria-hidden="true" />
                <p className="font-semibold text-espresso">{linkedAppointments.length} Appointment{linkedAppointments.length === 1 ? '' : 's'}</p>
                <p className="text-espresso-soft mt-0.5">View slot details</p>
              </button>
            </div>

            {/* Milestones preview */}
            <div>
              <h3 className="text-sm font-semibold text-espresso mb-2.5">Journey milestones</h3>
              <ul className="space-y-2 text-xs">
                {detailApp.stages.map((st) => (
                  <li key={st.id} className="flex items-center justify-between gap-3 rounded-lg bg-beige/40 px-3.5 py-2">
                    <span className="font-medium text-espresso">
                      {st.stepNumber}. {st.title}
                    </span>
                    <StatusIndicator status={st.status} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-beige-deep/70 flex flex-wrap justify-end gap-3">
              <button
                onClick={() => setDetailApp(null)}
                className="px-4 py-2 rounded-xl border border-beige-deep text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const target = detailApp;
                  setDetailApp(null);
                  if (target.status === 'Draft') {
                    resumeApplication(target.id);
                  } else {
                    navigate('journey', {
                      applicationId: target.id,
                      serviceId: target.serviceId,
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
              >
                <span>{detailApp.status === 'Draft' ? 'Resume Application' : 'Open Interactive Timeline'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTargetId)}
        title="Remove application from workspace?"
        description="This removes the selected local draft or hides the sample demonstration application from your list."
        confirmLabel="Remove"
        destructive
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteApplication(deleteTargetId);
          setDeleteTargetId(null);
        }}
      />
    </div>
  );
}
