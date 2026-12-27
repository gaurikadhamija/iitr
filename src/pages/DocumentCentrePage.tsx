import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Eye,
  FileText,
  Info,
  PlayCircle,
  RefreshCw,
  ScanLine,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ASSET_PATHS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { DocumentItem, DocumentStatus } from '../types/driveease';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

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
    removeDocumentUpload,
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
    window.setTimeout(() => setUploadProgress(56), 420);
    window.setTimeout(() => setUploadProgress(88), 900);
    window.setTimeout(() => {
      setUploadProgress(100);
      updateDocumentUpload(doc.id, doc.applicationId, {
        fileName: `sample_${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`,
        fileSize: '42 KB',
        fileType: 'application/pdf',
      });
      window.setTimeout(() => {
        setUploadingId(null);
        setUploadProgress(0);
      }, 280);
    }, 1350);
  };

  const handleFileUpload = (doc: DocumentItem, file: File | null) => {
    if (!file) return;
    setUploadingId(doc.id);
    setUploadProgress(22);

    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

    const finish = (previewUrl?: string) => {
      setUploadProgress(74);
      window.setTimeout(() => {
        setUploadProgress(100);
        updateDocumentUpload(doc.id, doc.applicationId, {
          fileName: file.name,
          fileSize: sizeLabel,
          fileType: file.type || 'application/octet-stream',
          previewUrl,
        });
        window.setTimeout(() => {
          setUploadingId(null);
          setUploadProgress(0);
        }, 280);
      }, 450);
    };

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => finish(typeof reader.result === 'string' ? reader.result : undefined);
      reader.onerror = () => finish(undefined);
      reader.readAsDataURL(file);
    } else {
      finish(undefined);
    }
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
              ? 'Check which papers you need, see photo tips, and preview files here safely.'
              : 'Organise required proofs, watch live scanning upload feedback, check accepted formats, and resolve flagged items.'}
          </p>
          {!isDemoMode && allDocuments.length === 0 && (
            <button
              onClick={() => setDemoMode(true)}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>Try with Sample Docs</span>
            </button>
          )}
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

      {/* Honest Verification Disclaimer */}
      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Only document metadata (filename, size, type) is saved to your workspace — DriveEase never stores raw files publicly and never marks a document as officially verified. Uploads stay <strong className="text-espresso">Uploaded</strong>; official scrutiny happens on Parivahan / Sarathi.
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
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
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

      {/* 3D Layered Document Stack Cards */}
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
            Start a guided draft to get a tailored checklist for your service, or switch on Demo Workspace to inspect sample uploaded documents and scanning animations.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => navigate('apply')}
              className="px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
            >
              Start Application
            </button>
            <button
              onClick={() => setDemoMode(true)}
              className="px-5 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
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
            className="mt-5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors"
          >
            Show All Documents
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleDocs.map((doc) => {
            const isUploading = uploadingId === doc.id;
            return (
              <motion.div
                layout
                key={doc.id}
                className="relative overflow-hidden rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-5 sm:p-6 doc-stack-card"
              >
                {/* Animated golden scan beam during upload */}
                {isUploading && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-16 animate-scan-beam z-10"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent 0%, rgba(184,138,90,0.34) 50%, rgba(122,79,52,0.5) 100%)',
                    }}
                  />
                )}

                <div className="relative flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {/* 3D Layered mini thumbnail */}
                    <div className="relative shrink-0">
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 translate-x-1 translate-y-1 rounded-xl bg-latte/45 border border-caramel/25"
                      />
                      <div className="relative h-14 w-14 rounded-xl bg-beige/90 border border-latte/70 overflow-hidden flex items-center justify-center shadow-warm-sm">
                        {doc.previewUrl ? (
                          <img
                            src={doc.previewUrl}
                            alt={doc.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <FileText className="h-6 w-6 text-coffee" aria-hidden="true" />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-display text-xl font-semibold text-espresso">
                          {doc.title}
                        </h2>
                        <StatusIndicator status={doc.status} />
                      </div>
                      <p className="text-xs text-espresso-soft mt-1">
                        {doc.category} · {doc.required ? 'Required' : 'Optional'} · {doc.acceptedFormats.join(', ')} · {doc.maxSizeLabel}
                      </p>
                      <p className="text-sm text-espresso-muted mt-2 leading-relaxed">
                        {simpleMode ? doc.simpleDescription : doc.description}
                      </p>

                      {doc.fileName && (
                        <p className="mt-2.5 text-xs font-mono text-espresso tabular-nums">
                          {doc.fileName} · {doc.fileSize} {doc.uploadedAt ? `· Added ${doc.uploadedAt}` : ''}
                        </p>
                      )}

                      {doc.reviewerNote && (
                        <div
                          className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2 ${
                            doc.status === 'Action Required'
                              ? 'bg-[#f8e8e4] text-[#7c3022]'
                              : 'bg-beige/55 text-espresso-muted'
                          }`}
                        >
                          {doc.status === 'Action Required' && (
                            <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{doc.reviewerNote}</span>
                        </div>
                      )}

                      {!doc.fileName && (
                        <p className="mt-2.5 text-xs text-coffee">
                          Tip: {doc.preparationTip}
                        </p>
                      )}

                      {isUploading && (
                        <div className="mt-3 max-w-xs">
                          <div className="flex justify-between text-[11px] text-coffee font-medium mb-1 tabular-nums">
                            <span>Scanning &amp; attaching locally...</span>
                            <span>{uploadProgress}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-beige overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-caramel to-coffee transition-all duration-200"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0 lg:pt-1">
                    {doc.fileName && (
                      <button
                        onClick={() => setPreviewDoc(doc)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
                        <span>Preview</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => runSimulatedScan(doc)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      <ScanLine className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
                      <span>Demo Scan</span>
                    </button>

                    <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark cursor-pointer transition-colors whitespace-nowrap">
                      {doc.fileName ? (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{doc.status === 'Action Required' ? 'Retry Upload' : doc.fileName ? 'Replace' : 'Upload File'}</span>
                      <input
                        type="file"
                        className="sr-only"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => handleFileUpload(doc, e.target.files?.[0] || null)}
                      />
                    </label>

                    {doc.fileName && !doc.id.startsWith('doc-demo-') && (
                      <button
                        onClick={() => removeDocumentUpload(doc.id)}
                        aria-label={`Remove ${doc.title}`}
                        className="p-2 rounded-xl text-espresso-soft hover:text-[#963d2c] hover:bg-[#f8e8e4] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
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
                className="p-1.5 rounded-lg text-espresso-soft hover:bg-beige/60"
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
                Status: <strong className="text-espresso">{previewDoc.status}</strong>. {previewDoc.reviewerNote || 'Ready for local review.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
