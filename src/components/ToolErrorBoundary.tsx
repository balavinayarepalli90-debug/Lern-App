import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  resetKey: string;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ToolErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally omit PII and raw student text from logs.
  }

  componentDidUpdate(prevProps: Props): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="paper-card p-6">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--red)]">View recovery</p>
        <h2 className="mt-1 text-lg font-bold">This study view could not be displayed.</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Your progress and other subjects are safe.</p>
        <button className="btn mt-4" onClick={() => this.setState({ hasError: false })}>
          Reload Workspace
        </button>
      </div>
    );
  }
}
