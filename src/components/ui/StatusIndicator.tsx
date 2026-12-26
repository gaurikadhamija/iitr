import { AlertCircle, CheckCircle2, Clock, FileCheck, UploadCloud, XCircle } from 'lucide-react';
import type { DocumentStatus, JourneyStageStatus, PaymentStatus } from '../../types/driveease';

type AnyStatus = DocumentStatus | JourneyStageStatus | PaymentStatus | string;

export function StatusIndicator({ status }: { status: AnyStatus }) {
  const s = status.toLowerCase();

  let colorClass = 'text-espresso-muted';
  let Icon = Clock;

  if (s === 'completed' || s === 'accepted' || s === 'successful' || s === 'confirmed') {
    colorClass = 'text-[#3c5e3a]';
    Icon = CheckCircle2;
  } else if (s === 'in progress' || s === 'under review' || s === 'rescheduled' || s === 'awaiting test (demo)' || s === 'in review (demo)') {
    colorClass = 'text-[#845324]';
    Icon = Clock;
  } else if (s === 'uploaded' || s === 'submitted (prototype)') {
    colorClass = 'text-[#6a4b35]';
    Icon = s === 'uploaded' ? UploadCloud : FileCheck;
  } else if (s === 'action required' || s === 'action required (demo)' || s === 'failed') {
    colorClass = 'text-[#963d2c]';
    Icon = AlertCircle;
  } else if (s === 'cancelled') {
    colorClass = 'text-espresso-soft';
    Icon = XCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
