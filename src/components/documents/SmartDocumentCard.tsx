import { useRef, useState, type DragEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DocumentItem, FileValidationResult } from '../../types/driveease';
import { evaluateDocumentItem, validateDocumentFile } from '../../lib/documentReadiness';
import { StatusIndicator } from '../ui/StatusIndicator';

interface PendingConfirmation {
  file: File;
  validation: FileValidationResult;
  previewUrl?: string;
}

export function SmartDocumentCard({
  doc,
  otherDocsInApp,
  simpleMode = false,
  allowSimulatedFailure = false,
  onUploadConfirmed,
  onUploadFailed,
  onRemove,
  onPreview,
  onDemoScan,
  isUploadingExternal = false,
  uploadProgressExternal = 0,
}: {
  doc: DocumentItem;
  otherDocsInApp: DocumentItem[];
  simpleMode?: boolean;
  allowSimulatedFailure?: boolean;
  onUploadConfirmed: (
    doc: DocumentItem,
    fileInfo: {
      fileName: string;
      fileSize: string;
      fileSizeBytes: number;
      fileType: string;
      fileHash: string;
      previewUrl?: string;
      validationState: 'valid' | 'warning';
      validationWarnings?: string[];
    }
  ) => void;
  onUploadFailed: (doc: DocumentItem, reason: string) => void;
  onRemove?: (doc: DocumentItem) => void;
  onPreview?: (doc: DocumentItem) => void;
  onDemoScan?: (doc: DocumentItem) => void;
  isUploadingExternal?: boolean;
  uploadProgressExternal?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [checking, setChecking] = useState(false);
  const [localProgress, setLocalProgress] = useState(0);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [validationError, setValidationError] = useState<string[] | null>(null);
  const [lastPickedFile, setLastPickedFile] = useState<File | null>(null);
  const [simulateNextFailure, setSimulateNextFailure] = useState(false);

  const evaluated = evaluateDocumentItem(doc);
  const isBusy = checking || isUploadingExternal;
  const progressValue = isUploadingExternal ? uploadProgressExternal : localProgress;

  const bucketBorderClass =
    evaluated.bucket === 'ready'
      ? 'border-[#3c5e3a]/35'
      : evaluated.bucket === 'invalid'
      ? 'border-[#9c4332]/45'
      : evaluated.bucket === 'attention'
      ? 'border-[#b88a5a]/60'
      : 'border-beige-deep/85';

  const processFile = async (file: File | null) => {
    if (!file) return;
    setLastPickedFile(file);
    setValidationError(null);
    setPending(null);
    setChecking(true);
    setLocalProgress(20);

    try {
      const validation = await validateDocumentFile(file, doc, otherDocsInApp);
      setLocalProgress(58);

      if (!validation.valid) {
        setLocalProgress(0);
        setChecking(false);
        setValidationError(validation.issues);
        onUploadFailed(doc, validation.issues[0]);
        return;
      }

      if (simulateNextFailure) {
        setSimulateNextFailure(false);
        setLocalProgress(0);
        setChecking(false);
        const msg =
          'Simulated temporary upload interruption. Your other documents and application details are safely preserved — click Retry Upload to continue.';
        setValidationError([msg]);
        onUploadFailed(doc, msg);
        return;
      }

      let previewUrl: string | undefined;
      if (file.type.startsWith('image/') && typeof FileReader !== 'undefined') {
        previewUrl = await new Promise<string | undefined>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
          reader.onerror = () => resolve(undefined);
          reader.readAsDataURL(file);
        });
      }

      setLocalProgress(100);
      setChecking(false);
      setPending({ file, validation, previewUrl });
    } catch {
      setLocalProgress(0);
      setChecking(false);
      const msg = 'Could not read this file in your browser. Please verify the file is not corrupted and try again.';
      setValidationError([msg]);
      onUploadFailed(doc, msg);
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const confirmPendingUpload = () => {
    if (!pending) return;
    const { file, validation, previewUrl } = pending;
    setPending(null);
    setValidationError(null);
    onUploadConfirmed(doc, {
      fileName: file.name,
      fileSize: validation.sizeLabel,
      fileSizeBytes: validation.sizeBytes,
      fileType: file.type || 'application/octet-stream',
      fileHash: validation.fingerprint,
      previewUrl,
      validationState: validation.warnings.length > 0 ? 'warning' : 'valid',
      validationWarnings: validation.warnings,
    });
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] || null;
    void processFile(dropped);
  };

  const badgeTone =
    evaluated.bucket === 'ready'
      ? 'bg-[#eef2ec] text-[#3c5e3a] border-[#3c5e3a]/20'
      : evaluated.bucket === 'attention'
      ? 'bg-[#f6ece0] text-[#845324] border-[#b88a5a]/35'
      : 'bg-[#f8e8e4] text-[#963d2c] border-[#9c4332]/25';

  const badgeText =
    evaluated.bucket === 'ready'
      ? 'Locally Validated'
      : evaluated.bucket === 'attention'
      ? 'Attention / Review'
      : evaluated.bucket === 'invalid'
      ? 'Invalid / Retry'
      : doc.required
      ? 'Missing (Required)'
      : 'Optional';

  return (
    <motion.div
      layout
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`relative overflow-hidden rounded-[22px] bg-cream-light/95 border p-5 sm:p-6 transition-all doc-stack-card ${
        isDragging ? 'border-coffee ring-2 ring-latte/70 bg-beige/45' : bucketBorderClass
      }`}
    >
      {/* Golden scan beam animation while checking / uploading */}
      {isBusy && (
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
                <img src={doc.previewUrl} alt={doc.title} className="h-full w-full object-cover" />
              ) : (
                <FileText className="h-6 w-6 text-coffee" aria-hidden="true" />
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-display text-lg sm:text-xl font-semibold text-espresso">
                {doc.title}
              </h3>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${badgeTone}`}>
                {badgeText}
              </span>
              <StatusIndicator status={doc.status} />
            </div>

            <p className="text-xs text-espresso-soft">
              {doc.category} ·{' '}
              <strong className="text-espresso">{doc.required ? 'Mandatory' : 'Optional'}</strong> ·{' '}
              {doc.acceptedFormats.join(', ')} · {doc.maxSizeLabel}
              {doc.isPrototypeRule !== false ? ' · Prototype rule' : ''}
            </p>

            <p className="text-xs sm:text-sm text-espresso-muted leading-relaxed">
              {simpleMode ? doc.simpleDescription : doc.description}
            </p>

            {doc.requirementReason && (
              <p className="text-xs text-espresso-soft">
                <strong className="text-espresso font-medium">Why required:</strong> {doc.requirementReason}
              </p>
            )}

            {doc.fileName && (
              <p className="text-xs font-mono text-espresso tabular-nums">
                {doc.fileName} · {doc.fileSize} {doc.uploadedAt ? `· Added ${doc.uploadedAt}` : ''}
              </p>
            )}

            {/* Local validation warnings */}
            {evaluated.warnings.length > 0 && (
              <div className="rounded-xl bg-[#f6ece0] border border-[#b88a5a]/35 px-3.5 py-2.5 text-xs text-[#6f441b] flex items-start gap-2 leading-relaxed">
                <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="space-y-0.5">
                  {evaluated.warnings.map((w, i) => (
                    <p key={i}>{w}</p>
                  ))}
                </div>
              </div>
            )}

            {/* Validation / upload error feedback */}
            {(validationError || evaluated.issues.length > 0 || doc.reviewerNote) && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2 ${
                  validationError || evaluated.bucket === 'invalid'
                    ? 'bg-[#f8e8e4] border border-[#9c4332]/25 text-[#7c3022]'
                    : 'bg-beige/55 text-espresso-muted'
                }`}
              >
                {validationError || evaluated.bucket === 'invalid' ? (
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#3c5e3a]" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  {validationError
                    ? validationError.map((err, idx) => <p key={idx}>{err}</p>)
                    : evaluated.issues.length > 0
                    ? evaluated.issues.map((err, idx) => <p key={idx}>{err}</p>)
                    : <p>{doc.reviewerNote}</p>}
                </div>
              </div>
            )}

            {!doc.fileName && !validationError && (
              <p className="text-xs text-coffee">
                Tip: {doc.preparationTip} Drag &amp; drop a file here or click Upload File.
              </p>
            )}

            {isBusy && (
              <div className="pt-1 max-w-xs">
                <div className="flex justify-between text-[11px] text-coffee font-medium mb-1 tabular-nums">
                  <span>Validating file locally...</span>
                  <span>{progressValue}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-beige overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-caramel to-coffee transition-all duration-200"
                    style={{ width: `${progressValue}%` }}
                  />
                </div>
              </div>
            )}

            {allowSimulatedFailure && (
              <label className="inline-flex items-center gap-2 text-[11px] text-espresso-soft cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={simulateNextFailure}
                  onChange={(e) => setSimulateNextFailure(e.target.checked)}
                  className="h-3.5 w-3.5 accent-coffee rounded"
                />
                <span>Simulate upload failure on next upload (demo recovery test)</span>
              </label>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 lg:pt-1">
          {doc.fileName && onPreview && (
            <button
              type="button"
              onClick={() => onPreview(doc)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-beige-deep text-xs font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
              <span>Preview</span>
            </button>
          )}

          {lastPickedFile && (validationError || evaluated.bucket === 'invalid') && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void processFile(lastPickedFile)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#9c4332]/40 bg-[#f8e8e4] text-[#7c3022] text-xs font-medium hover:bg-[#f2dbd5] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Upload</span>
            </button>
          )}

          {onDemoScan && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onDemoScan(doc)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-latte text-xs font-medium text-espresso hover:bg-beige/60 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ScanLine className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
              <span>Demo Scan</span>
            </button>
          )}

          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark cursor-pointer transition-colors whitespace-nowrap">
            {doc.fileName ? (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {validationError || evaluated.bucket === 'invalid'
                ? 'Replace File'
                : doc.fileName
                ? 'Replace'
                : 'Upload File'}
            </span>
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => void processFile(e.target.files?.[0] || null)}
            />
          </label>

          {doc.fileName && onRemove && (
            <button
              type="button"
              onClick={() => onRemove(doc)}
              aria-label={`Remove ${doc.title}`}
              className="p-2 rounded-xl text-espresso-soft hover:text-[#963d2c] hover:bg-[#f8e8e4] transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Preview-before-confirmation dialog */}
      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`confirm-upload-${doc.id}`}
        >
          <div
            onClick={() => setPending(null)}
            className="absolute inset-0 bg-espresso/45 backdrop-blur-[2px]"
          />
          <div className="relative w-full max-w-lg rounded-2xl bg-cream-light border border-latte/65 p-6 shadow-warm-lg space-y-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-beige-deep/70">
              <div>
                <h2
                  id={`confirm-upload-${doc.id}`}
                  className="font-display text-xl font-semibold text-espresso"
                >
                  Preview &amp; confirm upload
                </h2>
                <p className="text-xs text-espresso-soft mt-1">
                  {doc.title} · {pending.file.name} ({pending.validation.sizeLabel})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPending(null)}
                aria-label="Cancel upload"
                className="p-1.5 rounded-lg text-espresso-soft hover:bg-beige/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pending.previewUrl ? (
              <div className="rounded-xl overflow-hidden border border-beige-deep bg-beige/40 max-h-64 flex items-center justify-center">
                <img src={pending.previewUrl} alt="Upload preview" className="max-h-64 object-contain" />
              </div>
            ) : (
              <div className="rounded-xl bg-beige/55 p-6 text-center">
                <FileText className="h-9 w-9 text-coffee mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm font-medium text-espresso">{pending.file.name}</p>
                <p className="text-xs text-espresso-muted mt-0.5">
                  {pending.file.type || 'PDF Document'} · {pending.validation.sizeLabel}
                </p>
              </div>
            )}

            <div className="rounded-xl bg-[#eef2ec] border border-[#3c5e3a]/25 px-3.5 py-2.5 text-xs text-[#3c5e3a] flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Passed DriveEase local checks (format, file size, and header integrity). Official verification still happens on Parivahan / Sarathi.
              </span>
            </div>

            {pending.validation.warnings.length > 0 && (
              <div className="rounded-xl bg-[#f6ece0] border border-[#b88a5a]/35 px-3.5 py-2.5 text-xs text-[#6f441b] space-y-1">
                {pending.validation.warnings.map((w, i) => (
                  <p key={i} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="px-4 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 cursor-pointer"
              >
                Choose Different File
              </button>
              <button
                type="button"
                onClick={confirmPendingUpload}
                className="px-5 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark cursor-pointer"
              >
                Confirm Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
