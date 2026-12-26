import { ShieldCheck, Sparkles, Cloud, ArrowRight, RefreshCw, AlertCircle, HardDrive } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IS_FILE_PROTOCOL } from '../../lib/firebase';

interface AuthPromptCardProps {
  title?: string;
  description?: string;
  compact?: boolean;
  showDemoOption?: boolean;
}

export function AuthPromptCard({
  title = 'Sign in to save & sync your workspace',
  description = 'Your drafts, document checklist, tour progress, and demo previews stay securely tied to your account across devices. Real government submissions still happen on Parivahan.',
  compact = false,
  showDemoOption = true,
}: AuthPromptCardProps) {
  const { signInWithGoogle, isAuthBusy, isDemoMode, setDemoMode } = useApp();

  if (IS_FILE_PROTOCOL) {
    return (
      <div className="rounded-2xl bg-[#FCF9F3] border border-[#D6B08C]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E8DCC3] flex items-center justify-center text-[#7A4F34] shrink-0">
            <HardDrive className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#3B2A20]">Standalone Demonstration Mode</p>
            <p className="text-xs text-[#3B2A20]/70 mt-0.5 leading-relaxed">
              Running directly from your computer with no server required. Drafts, document metadata, and demo records save locally in your browser.
            </p>
          </div>
        </div>
        {showDemoOption && !isDemoMode && (
          <button
            type="button"
            onClick={() => setDemoMode(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8DCC3] text-[#3B2A20] text-xs font-medium hover:bg-[#D6B08C]/60 transition-colors shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#7A4F34]" />
            Load Demo Data
          </button>
        )}
      </div>
    );
  }

  if (compact) {
    return (
      <div className="rounded-2xl bg-[#FCF9F3] border border-[#D6B08C]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8DCC3] flex items-center justify-center text-[#7A4F34] shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#3B2A20]">{title}</p>
            <p className="text-xs text-[#3B2A20]/70 mt-0.5 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={isAuthBusy}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#7A4F34] text-[#F6F1E6] text-xs font-medium hover:bg-[#5F3C26] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {isAuthBusy ? 'Signing in...' : 'Sign in with Google'}
          </button>
          {showDemoOption && !isDemoMode && (
            <button
              type="button"
              onClick={() => setDemoMode(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8DCC3] text-[#3B2A20] text-xs font-medium hover:bg-[#D6B08C]/60 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#7A4F34]" />
              Try Demo
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-[#FCF9F3] border border-[#D6B08C]/65 p-6 sm:p-8 shadow-sm">
      <div className="max-w-xl mx-auto text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E8DCC3] flex items-center justify-center text-[#7A4F34]">
          <Cloud className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="font-serif text-2xl font-semibold text-[#3B2A20]">{title}</h2>
          <p className="text-sm text-[#3B2A20]/75 leading-relaxed">{description}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={isAuthBusy}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#7A4F34] text-[#F6F1E6] text-sm font-medium hover:bg-[#5F3C26] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            {isAuthBusy ? 'Connecting Google...' : 'Continue with Google'}
            <ArrowRight className="w-4 h-4" />
          </button>
          {showDemoOption && !isDemoMode && (
            <button
              type="button"
              onClick={() => setDemoMode(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#E8DCC3] text-[#3B2A20] text-sm font-medium hover:bg-[#D6B08C]/60 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#7A4F34]" />
              Explore Demo Workspace
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function DataErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl bg-[#FDF4EE] border border-[#B88A5A]/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#7A4F34] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-[#3B2A20]">Could not sync with cloud storage</p>
          <p className="text-xs text-[#3B2A20]/75 mt-0.5">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A4F34] text-[#F6F1E6] text-xs font-medium hover:bg-[#5F3C26] transition-colors shrink-0 cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry sync
      </button>
    </div>
  );
}
