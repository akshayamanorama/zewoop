import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, info.componentStack);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex flex-col items-center justify-center gap-4 px-8"
          style={{ minHeight: '100dvh', background: 'var(--bg)' }}
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{ background: 'var(--bg3)' }}
          >
            <span className="text-2xl">!</span>
          </div>
          <h1
            className="text-xl font-bold"
            style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
          >
            Something went wrong
          </h1>
          <p
            className="text-sm text-center max-w-xs"
            style={{ color: 'var(--tx3)' }}
          >
            An unexpected error occurred. Please try again.
          </p>
          <button
            onClick={this.handleRetry}
            className="mt-2 px-6 py-3 rounded-xl border-none cursor-pointer font-sans font-semibold text-sm"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
