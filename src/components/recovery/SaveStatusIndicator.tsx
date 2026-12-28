import { AlertCircle, CheckCircle2, CloudOff, Loader2 } from 'lucide-react';
import type { SaveStatus } from '../../types/driveease';

function formatSavedTime(iso: string | null): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function SaveStatusIndicator({
  status,
  lastSavedAt,
  error,
  onRetry,
  compact = false,
}: {
  status: SaveStatus;
  lastSavedAt: string | null;
  error?: string | null;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const timeLabel = formatSavedTime(lastSavedAt);

  if (status === 'saving') {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#845324] whitespace-nowrap"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
        <span>Saving draft...</span>
      </span>
    );
  }

  if (status === 'offline') {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#845324] whitespace-nowrap"
      >
        <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Offline — saved locally{timeLabel && !compact ? ` · ${timeLabel}` : ''}
        </span>
      </span>
    );
  }

  if (status === 'error') {
    return (
      <span role="alert" className="inline-flex items-center gap-2 text-xs font-medium text-[#963d2c]">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{error || 'Could not save draft'}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="underline font-semibold hover:text-espresso whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
        )}
      </span>
    );
  }

  if (status === 'saved' || timeLabel) {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3c5e3a] whitespace-nowrap"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {compact ? 'Saved' : 'Draft saved'}
          {timeLabel ? ` · Last saved ${timeLabel}` : ''}
        </span>
      </span>
    );
  }

  return (
    <span className="text-xs text-espresso-soft whitespace-nowrap">
      Auto-save enabled
    </span>
  );
}
