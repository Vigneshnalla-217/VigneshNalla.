import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface SectionErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  silentFallback?: ReactNode;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

export class SectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful containment without polluting console or crashing sibling sections
  }

  render() {
    if (this.state.hasError) {
      if (this.props.silentFallback !== undefined) {
        return this.props.silentFallback;
      }

      return (
        <div
          role="region"
          className="mx-auto my-8 max-w-2xl rounded-2xl border border-[var(--vn-border)] bg-[var(--vn-surface)] p-6 text-center"
        >
          <AlertTriangle className="mx-auto h-6 w-6 text-[#FF557F]" />
          <p className="mt-2 font-display text-base font-semibold text-[var(--vn-ink)]">
            {this.props.fallbackTitle || 'This module is temporarily unavailable.'}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-canvas)] px-4 py-2 text-xs font-semibold text-[var(--vn-ink)] hover:border-[#FF557F]/50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#FF557F]" />
            <span>Retry Section</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
