import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  label?: string;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(this.props.label ?? "view", error, info);
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="paper-card p-4">
          <p className="world-a-heading">This view could not open.</p>
          <p className="muted mt-2">Reload the page or switch subject. Other tools stay available.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
