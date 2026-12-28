import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isPermissionError: boolean;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      isPermissionError: false,
      isQuotaError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const msg = error?.message || '';
    const isPermissionError = msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied');
    const isQuotaError = msg.includes('Quota exceeded');
    return {
      hasError: true,
      isPermissionError,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('DriveEase UI ErrorBoundary:', error.message, info.componentStack);
  }

  private handleReload = () => {
    this.setState({ hasError: false, isPermissionError: false, isQuotaError: false });
    window.location.reload();
  };

  private handleResume = () => {
    this.setState({ hasError: false, isPermissionError: false, isQuotaError: false });
    try {
      window.location.hash = '#apply';
    } catch {
      // Ignore hash errors
    }
  };

  private handleHome = () => {
    this.setState({ hasError: false, isPermissionError: false, isQuotaError: false });
    try {
      window.location.hash = '#home';
    } catch {
      // Ignore hash errors
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.state.isQuotaError
      ? 'Daily storage quota reached'
      : this.state.isPermissionError
      ? 'Workspace access restricted'
      : "Don't worry! Your application progress has been saved.";

    const description = this.state.isQuotaError
      ? 'The database free-tier daily quota has been reached and resets at midnight Pacific time. You can continue safely in local preview mode.'
      : this.state.isPermissionError
      ? 'Please sign in again with your Google account to access your private DriveEase records.'
      : 'An unexpected interruption occurred while rendering this view. Your locally saved draft details and document statuses remain intact — you can safely continue where you left off.';

    return (
      <div className="min-h-screen bg-[#F6F1E6] text-[#3B2A20] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl bg-[#FCF9F3] border border-[#D6B08C]/60 p-8 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E8DCC3] flex items-center justify-center text-[#7A4F34]">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-2xl font-semibold text-[#3B2A20]">{title}</h1>
            <p className="text-sm text-[#3B2A20]/75 leading-relaxed">{description}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {!this.state.isPermissionError && (
              <button
                type="button"
                onClick={this.handleResume}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A4F34] text-[#F6F1E6] text-sm font-medium hover:bg-[#5F3C26] transition-colors cursor-pointer"
              >
                Resume Application
              </button>
            )}
            <button
              type="button"
              onClick={this.handleHome}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#D6B08C] text-[#3B2A20] text-sm font-medium hover:bg-[#E8DCC3]/60 transition-colors cursor-pointer"
            >
              Return Home
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[#7A4F34] text-sm font-medium hover:bg-[#E8DCC3]/45 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
