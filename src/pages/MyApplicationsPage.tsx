import { useMemo, useState } from 'react';
import {
  ArrowRight,
  FileText,
  Info,
  PlayCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { ASSET_PATHS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

export function MyApplicationsPage() {
  const {
    allApplications,
    navigate,
    deleteApplication,
    setDemoMode,
    isDemoMode,
    authReady,
    user,
    isDataLoading,
    dataError,
    retryLoadData,
  } = useApp();

  const [filter, setFilter] = useState<'all' | 'draft' | 'active'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'status'>('updated');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const base =
      filter === 'draft'
        ? allApplications.filter((a) => a.status === 'Draft')
        : filter === 'active'
        ? allApplications.filter((a) => a.status !== 'Draft')
        : allApplications;

    const q = searchQuery.trim().toLowerCase();
    const searched = q
      ? base.filter(
          (a) =>
            a.serviceName.toLowerCase().includes(q) ||
            a.referenceNumber.toLowerCase().includes(q) ||
            a.rtoCode.toLowerCase().includes(q) ||
            a.stateName.toLowerCase().includes(q)
        )
      : base;

    return [...searched].sort((a, b) => {
      if (sortBy === 'name') return a.serviceName.localeCompare(b.serviceName);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [allApplications, filter, searchQuery, sortBy]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            My Applications
          </h1>
          <p className="mt-2 text-sm sm:text-base text-espresso-muted">
            Saved drafts, prototype submissions, and sample demo records in one calm list.
          </p>
        </div>

        <button
          onClick={() => navigate('apply')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>New Application</span>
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {([
            { id: 'all', label: `All (${allApplications.length})` },
            { id: 'draft', label: 'Drafts' },
            { id: 'active', label: 'Submitted / Demo' },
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
              placeholder="Search service, ref, RTO..."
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
            No applications in this view yet
          </h2>
          <p className="mt-2 text-sm text-espresso-muted max-w-md mx-auto leading-relaxed">
            Begin a step-by-step application draft, or turn on the Demo Workspace to explore a realistic sample application without entering real details.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => navigate('apply')}
              className="px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
            >
              Start Guided Application
            </button>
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
              return (
                <div
                  key={app.id}
                  className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 hover:bg-cream/60 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-display text-xl font-semibold text-espresso">
                        {app.serviceName}
                      </h2>
                      <StatusIndicator status={app.status} />
                    </div>
                    <p className="text-xs text-espresso-soft tabular-nums">
                      <span className="font-mono">{app.referenceNumber}</span>
                      {' · '}
                      {app.stateName} ({app.rtoCode})
                      {' · '}
                      Updated {app.updatedAt}
                      {app.isDemo ? ' · Sample Demo Record' : ''}
                    </p>
                    <p className="text-xs text-espresso-muted tabular-nums">
                      Timeline progress: {completed} of {app.stages.length} stages completed
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      onClick={() =>
                        navigate(app.status === 'Draft' ? 'apply' : 'journey', {
                          applicationId: app.id,
                          serviceId: app.serviceId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                    >
                      <span>{app.status === 'Draft' ? 'Resume Draft' : 'View Timeline'}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => navigate('documents', { applicationId: app.id })}
                      className="px-3.5 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                    >
                      Documents
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(app.id)}
                      aria-label={`Remove ${app.serviceName}`}
                      className="p-2 rounded-xl text-espresso-soft hover:text-[#963d2c] hover:bg-[#f8e8e4] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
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
            : 'Records listed here are stored locally in your browser. Sign in with Google to sync them across devices. Official application status is always governed by Parivahan / Sarathi.'}
        </p>
      </div>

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
