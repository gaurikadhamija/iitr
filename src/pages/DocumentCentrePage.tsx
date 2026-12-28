import { useMemo, useState } from 'react';
import { FileText, Info, PlayCircle, X } from 'lucide-react';
import { ASSET_PATHS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { DocumentItem, DocumentStatus } from '../types/driveease';
import { computeDocumentReadiness } from '../lib/documentReadiness';
import { SafeImage } from '../components/ui/SafeImage';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';
import { DocumentReadinessPanel } from '../components/documents/DocumentReadinessPanel';
import { SmartDocumentCard } from '../components/documents/SmartDocumentCard';

const STATUS_FILTERS: ('All' | DocumentStatus)[] = [
  'All',
  'Not Uploaded',
  'Uploaded',
  'Under Review',
  'Accepted',
  'Action Required',
];

export function DocumentCentrePage() {
  const {
    allApplications,
    allDocuments,
    activeApplication,
    setActiveApplicationId,
    updateDocumentUpload,
    recordDocumentFailure,
    removeDocumentUpload,
    resumeApplication,
    simpleMode,
    isDemoMode,
    setDemoMode,
    navigate,
    authReady,
    user,
    isDataLoading,
    dataError,
    retryLoadData,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'All' | DocumentStatus>('All');
  const [scope, setScope] = useState<'active' | 'all'>('all');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  const scopedDocs = useMemo(() => {
    if (scope === 'active' && activeApplication) {
      return allDocuments.filter((d) => d.applicationId === activeApplication.id);
    }
    return allDocuments;
  }, [allDocuments, activeApplication, scope]);

  const readinessSummary = useMemo(() => computeDocumentReadiness(scopedDocs), [scopedDocs]);

  const visibleDocs = useMemo(
    () => (statusFilter === 'All' ? scopedDocs : scopedDocs.filter((d) => d.status === statusFilter)),
    [scopedDocs, statusFilter]
  );

  const statusCounts = useMemo(() => {
    const map = new Map<string, number>();
    map.set('All', scopedDocs.length);
    for (const d of scopedDocs) {
      map.set(d.status, (map.get(d.status) || 0) + 1);
    }
    return map;
  }, [scopedDocs]);

  const runSimulatedScan = (doc: DocumentItem) => {
    setUploadingId(doc.id);
    setUploadProgress(18);
    window.setTimeout(() => setUploadProgress(56), 380);
    window.setTimeout(() => setUploadProgress(88), 780);
    window.setTimeout(() => {
      setUploadProgress(100);
      const isSmallSpec = doc.id.includes('photo') || doc.id.includes('sig');
      updateDocumentUpload(doc.id, doc.applicationId, {
        fileName: `sample_${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.${isSmallSpec ? 'jpg' : 'pdf'}`,
        fileSize: isSmallSpec ? '18 KB' : '142 KB',
        fileSizeBytes: isSmallSpec ? 18 * 1024 : 142 * 1024,
        fileType: isSmallSpec ? 'image/jpeg' : 'application/pdf',
        fileHash: `demo-${doc.id}`,
        validationState: 'valid',
      });
      window.setTimeout(() => {
        setUploadingId(null);
        setUploadProgress(0);
      }, 260);
    }, 1150);
  };

  return (
    <div id="tour-documents" className="space-y-8">
      {/* Visual Hero Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 overflow-hidden shadow-warm-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            Document Centre
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed max-w-xl">
            {simpleMode
              ? 'Check which papers you need, drag & drop files safely, and see right away if anything is missing.'
              : 'Organise service-specific proofs, run smart client-side readiness checks, preview before confirming, and recover cleanly from any upload error.'}
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            {!isDemoMode && allDocuments.length === 0 && (
              <button
                onClick={() => setDemoMode(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap cursor-pointer"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                <span>Try with Sample Docs</span>
              </button>
            )}
            {activeApplication && activeApplication.status === 'Draft' && (
              <button
                onClick={() => resumeApplication(activeApplication.id)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Resume Draft Wizard</span>
              </button>
            )}
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 h-full min-h-[220px] bg-beige">
          <SafeImage
            src={ASSET_PATHS.docScan}
            alt="3D illustration of layered identity document cards floating above a folder with a warm scanning beam"
            fallbackTitle="Document Centre"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {authReady && !user && (
        <AuthPromptCard
          compact
          title="Sync your document checklist across devices"
          description="File metadata and status are stored privately when signed in. Image previews stay in your current session only."
        />
      )}

      {/* Smart Document Readiness Dashboard */}
      {scopedDocs.length > 0 && (
        <DocumentReadinessPanel
          summary={readinessSummary}
          serviceName={
            scope === 'active' && activeApplication
              ? activeApplication.serviceName
              : 'All tracked applications'
          }
          onActionClick={
            readinessSummary.isReadyForSubmission
              ? undefined
              : () => setStatusFilter(readinessSummary.invalidCount > 0 ? 'Action Required' : 'Not Uploaded')
          }
          actionLabel={readinessSummary.invalidCount > 0 ? 'Show Flagged Items' : 'Show Missing Docs'}
        />
      )}

      {/* Honest Verification Disclaimer */}
      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Only document metadata (filename, size, type) is saved to your workspace — DriveEase never stores raw files publicly and never marks a document as officially verified. Local checks run strictly inside your browser; official scrutiny happens only on Parivahan / Sarathi.
        </span>
      </div>

      {/* Application Scope & Status Filter Tabs */}
      {allDocuments.length > 0 && (
        <div className="space-y-3">
          {allApplications.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-espresso-muted flex items-center gap-2">
                <span>Filter by application:</span>
                <select
                  value={scope === 'all' ? '__all__' : activeApplication?.id || '__all__'}
                  onChange={(e) => {
                    if (e.target.value === '__all__') {
                      setScope('all');
                    } else {
                      setActiveApplicationId(e.target.value);
                      setScope('active');
                    }
                  }}
                  className="rounded-xl bg-cream-light border border-beige-deep/85 px-3 py-1.5 text-xs sm:text-sm text-espresso focus:outline-coffee"
                >
                  <option value="__all__">All Applications ({allDocuments.length} docs)</option>
                  {allApplications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.serviceName} ({app.referenceNumber})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-coffee text-cream-light'
                    : 'bg-cream-light text-espresso-muted border border-beige-deep/70 hover:bg-beige/60 hover:text-espresso'
                }`}
              >
                {st} ({statusCounts.get(st) || 0})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Smart Document Checklist Cards */}
      {isDataLoading ? (
        <CardListSkeleton rows={3} />
      ) : allDocuments.length === 0 ? (
        <div className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-8 sm:p-12 text-center shadow-warm-sm">
          <div className="mx-auto mb-6 h-32 w-44 rounded-2xl overflow-hidden bg-beige shadow-warm-sm">
            <SafeImage
              src={ASSET_PATHS.docScan}
              alt="3D document scanning illustration"
              fallbackTitle="Documents"
              className="h-full w-full object-cover"
            />
          </div>
          <h2 className="font-display text-2xl font-semibold text-espresso">
            Your document checklist appears once you start an application
          </h2>
          <p className="mt-2 text-sm text-espresso-muted max-w-md mx-auto leading-relaxed">
            Start a guided draft to get a service-specific readiness checklist, or switch on Demo Workspace to inspect sample uploaded documents and validation states.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => navigate('apply')}
              className="px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors cursor-pointer"
            >
              Start Application
            </button>
            <button
              onClick={() => setDemoMode(true)}
              className="px-5 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
            >
              Load Sample Documents
            </button>
          </div>
        </div>
      ) : visibleDocs.length === 0 ? (
        <div className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-8 sm:p-10 text-center shadow-warm-sm">
          <p className="font-display text-xl font-semibold text-espresso">
            No documents match &ldquo;{statusFilter}&rdquo;
          </p>
          <p className="mt-1.5 text-sm text-espresso-muted">
            Switch to All statuses or show documents across all applications.
          </p>
          <button
            onClick={() => {
              setStatusFilter('All');
              setScope('all');
            }}
            className="mt-5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors cursor-pointer"
          >
            Show All Documents
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleDocs.map((doc) => (
            <SmartDocumentCard
              key={doc.id}
              doc={doc}
              otherDocsInApp={allDocuments.filter((d) => d.applicationId === doc.applicationId)}
              simpleMode={simpleMode}
              allowSimulatedFailure
              isUploadingExternal={uploadingId === doc.id}
              uploadProgressExternal={uploadProgress}
              onPreview={(d) => setPreviewDoc(d)}
              onDemoScan={runSimulatedScan}
              onUploadConfirmed={(target, fileInfo) => {
                updateDocumentUpload(target.id, target.applicationId, fileInfo);
              }}
              onUploadFailed={(target, reason) => {
                recordDocumentFailure(target.id, target.applicationId, reason);
              }}
              onRemove={(target) => removeDocumentUpload(target.id)}
            />
          ))}
        </div>
      )}

      {/* Photo & Signature Preparation Guide */}
      <section className="rounded-[22px] bg-beige/60 border border-beige-deep/85 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="font-display text-xl font-semibold text-espresso">Photograph guidelines</h3>
          <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
            Use a recent front-facing colour portrait taken against a plain light wall in even daylight. Keep eyes clearly visible, avoid sunglasses or caps, and check your state’s exact file-size limit (commonly 20 KB – 50 KB in JPG format).
          </p>
        </div>
        <div>
          <h3 className="font-display text-xl font-semibold text-espresso">Signature guidelines</h3>
          <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
            Sign with dark blue or black ink on unruled white paper. Capture straight from above without shadows, crop neatly around the edges, and keep the file crisp within typical limits (commonly 10 KB – 20 KB in JPG format).
          </p>
        </div>
      </section>

      {/* Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
        >
          <div
            onClick={() => setPreviewDoc(null)}
            className="absolute inset-0 bg-espresso/45 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-lg rounded-2xl bg-cream-light border border-latte/65 p-6 shadow-warm-lg">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-beige-deep/70">
              <div>
                <h2 id="doc-preview-title" className="font-display text-xl font-semibold text-espresso">
                  {previewDoc.title}
                </h2>
                <p className="text-xs text-espresso-soft mt-1 font-mono">
                  {previewDoc.fileName} · {previewDoc.fileSize}
                </p>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-espresso-soft hover:bg-beige/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5">
              {previewDoc.previewUrl ? (
                <div className="rounded-xl overflow-hidden border border-beige-deep bg-beige/40 max-h-80 flex items-center justify-center">
                  <img src={previewDoc.previewUrl} alt={previewDoc.title} className="max-h-80 object-contain" />
                </div>
              ) : (
                <div className="rounded-xl bg-beige/55 p-8 text-center">
                  <FileText className="h-10 w-10 text-coffee mx-auto mb-2" aria-hidden="true" />
                  <p className="text-sm font-medium text-espresso">{previewDoc.fileName}</p>
                  <p className="text-xs text-espresso-muted mt-1">
                    {previewDoc.fileType || 'Document file'} · Stored in local preview
                  </p>
                </div>
              )}
              <p className="mt-4 text-xs text-espresso-muted leading-relaxed">
                Status: <strong className="text-espresso">{previewDoc.status}</strong>.{' '}
                {previewDoc.reviewerNote || 'Ready for local review.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
