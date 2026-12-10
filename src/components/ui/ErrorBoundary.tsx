import React from 'react';
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react';
import { extractSafeErrorMessage } from '../../utils/safeText';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  scopeLabel?: string;
  onReset?: () => void;
  onFallbackNavigate?: () => void;
  fallbackNavigateLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: extractSafeErrorMessage(
        error,
        'An unexpected display error occurred. Your saved wellbeing data is safe.'
      ),
    };
  }

  componentDidCatch(_error: Error, _info: React.ErrorInfo): void {
    // Intentionally avoid logging raw error payloads or sensitive browser state.
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const scopeLabel = this.props.scopeLabel || 'CampusWell AI';

    return (
      <div
        role="alert"
        className="w-full max-w-xl mx-auto my-8 rounded-xl border border-amber-200 bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-700" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-950">
              {scopeLabel} encountered a temporary display issue
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {this.state.errorMessage ||
                'Something unexpected happened while rendering this view. Your saved check-ins and privacy settings remain intact.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0369A1] px-4 py-2 text-xs font-semibold text-white hover:bg-[#075985] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Try Again</span>
          </button>

          {this.props.onFallbackNavigate && (
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                this.props.onFallbackNavigate?.();
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{this.props.fallbackNavigateLabel || 'Return to Dashboard'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }
}
