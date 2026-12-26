import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  resetKey?: string;
  onReset?: () => void;
  onResetToSafe?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : 'Unexpected view error';
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('[Lernheft ErrorBoundary]', this.props.resetKey ?? '', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  handleSwitchToSafe = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onResetToSafe?.();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-8 max-w-xl rounded-[8px] border border-[#EAE2D8] bg-[#FFFFFF] p-6 text-[#292524] dark:border-[#443E3A] dark:bg-[#332F2D] dark:text-[#FFF8F0]"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B4432E] dark:text-[#E05252]" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B4432E] dark:text-[#E05252]">
                View Recovery
              </p>
              <h2 className="font-serif text-base font-semibold tracking-tight">
                {this.props.fallbackTitle ?? 'This study view could not be displayed'}
              </h2>
              <p className="text-sm text-[#6B655F] dark:text-[#C8BFB5]">
                Your progress and other subjects are safe. Retry this section or switch to Physics.
              </p>
              {this.state.errorMessage && (
                <p className="rounded border border-[#EAE2D8] bg-[#FFF8F0] px-2.5 py-1.5 font-mono text-xs text-[#6B655F] dark:border-[#443E3A] dark:bg-[#292524] dark:text-[#C8BFB5]">
                  {this.state.errorMessage}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={this.handleRetry}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#292524] bg-[#292524] px-4 py-2 text-sm font-medium text-[#FFFFFF] transition-colors hover:opacity-90 dark:border-[#FFF8F0] dark:bg-[#FFF8F0] dark:text-[#292524]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Retry View
                </button>
                {this.props.onResetToSafe && (
                  <button
                    type="button"
                    onClick={this.handleSwitchToSafe}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#EAE2D8] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#292524] transition-colors hover:bg-[#FFF8F0] dark:border-[#443E3A] dark:bg-[#292524] dark:text-[#FFF8F0] dark:hover:bg-[#2A2824]"
                  >
                    Switch to Physics
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
