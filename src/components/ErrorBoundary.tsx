import { AlertCircle, RefreshCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  variant?: 'page' | 'modal';
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error captured cleanly by boundary fallback UI
  }

  private handleReset = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.variant === 'modal') {
      return (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="modal-error-title"
          data-top-overlay="true"
          className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 dark:bg-black/75"
        >
          <div className="w-full max-w-md rounded-xl border border-[var(--color-hairline)] bg-[var(--color-paper)] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent-text)]"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="modal-error-title"
                  className="font-serif text-xl font-medium text-[var(--color-ink)]"
                >
                  Unable to open study panel
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                  A study module failed to load — this can happen after an update or when your
                  connection drops briefly.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex min-h-[38px] items-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]"
              >
                Return to Archive
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[var(--color-accent-bg)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--color-accent-bg-hover)]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reload Page</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-paper)] px-6 py-16 text-[var(--color-ink)]">
        <div className="w-full max-w-lg rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] p-8">
          <p className="font-mono text-xs text-[var(--color-ink-muted)]">Wiebe Family Archive</p>
          <h1 className="mt-2 font-serif text-2xl font-medium text-[var(--color-ink)]">
            Something interrupted the page
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Your saved verses, essays, and study notes remain stored safely in your browser. Reload
            the page to continue reading.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[var(--color-accent-bg)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-bg-hover)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Reload Archive</span>
            </button>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex min-h-[42px] items-center rounded-md border border-[var(--color-hairline)] bg-[var(--color-paper)] px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-stone-wash)]"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }
}
