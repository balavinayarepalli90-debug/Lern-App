import React from 'react';

interface Props {
  resetKey: string;
  onResetToSafe?: () => void;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ToolErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[Lernheft ToolErrorBoundary]', this.props.resetKey, error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="rounded border border-[#F0C4C4] bg-[#FDF2F2] p-6 text-[#1C1B19]">
        <p className="text-xs font-bold uppercase tracking-wide text-[#C62828]">View Recovery</p>
        <h2 className="mt-1 font-sans text-lg font-bold">This study view could not be displayed.</h2>
        <p className="mt-1 text-sm text-[#57534C]">
          Your progress and other subjects are safe. Details: <code>{this.state.message}</code>
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="min-h-11 rounded bg-[#1C1B19] px-4 py-2 text-sm font-medium text-white"
          >
            Retry View
          </button>
          {this.props.onResetToSafe && (
            <button
              type="button"
              onClick={this.props.onResetToSafe}
              className="min-h-11 rounded border border-[#E6E3DC] bg-white px-4 py-2 text-sm font-medium"
            >
              Switch to Physics
            </button>
          )}
        </div>
      </div>
    );
  }
}
