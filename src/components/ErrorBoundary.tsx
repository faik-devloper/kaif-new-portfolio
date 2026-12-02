import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Mail, RotateCcw } from 'lucide-react';
import { PERSONAL_PROFILE } from '../data/portfolioData';
import { sanitizeApiErrorMessage } from '../utils/rateLimitPolicy';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isRateLimit: boolean;
  safeMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    isRateLimit: false,
    safeMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const clean = sanitizeApiErrorMessage(error?.message || 'Unexpected rendering issue');
    const isRateLimit = /rate\s*exceeded|too many requests|quota|429|resource_exhausted/i.test(
      clean,
    );

    return {
      hasError: true,
      isRateLimit,
      safeMessage: isRateLimit
        ? 'An external service temporarily exceeded its request rate limit. Core static sections remain safe to reload.'
        : 'A temporary rendering issue interrupted this view. Reload below to restore the portfolio.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    const safeMsg = sanitizeApiErrorMessage(error?.message || 'Render error');
    console.error('Portfolio render recovery triggered:', safeMsg, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, isRateLimit: false, safeMessage: '' });
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#060608] text-zinc-100 flex items-center justify-center px-5 py-12">
        <div
          role="alert"
          className="w-full max-w-lg bg-[#0B0C10] border border-red-800/60 p-7 sm:p-9 space-y-5 shadow-2xl"
        >
          <div className="flex items-start gap-3.5">
            <AlertTriangle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-mono tracking-[0.2em] uppercase text-red-400">
                {PERSONAL_PROFILE.title}
              </p>
              <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                {this.state.isRateLimit ? 'Service Temporarily Rate-Limited' : 'View Interrupted'}
              </h1>
              <p className="mt-2 text-sm text-zinc-300 leading-relaxed">
                {this.state.safeMessage}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-600 border border-red-600/60 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Recover View</span>
            </button>

            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/15 cursor-pointer"
            >
              <span>Reload Page</span>
            </button>

            <a
              href={`mailto:${PERSONAL_PROFILE.contact.email}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white border border-white/10"
            >
              <Mail className="w-3.5 h-3.5 text-red-400" />
              <span>Email Kaif</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
}
