import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

interface ParkErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  onRecover?: () => void;
}

interface ParkErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ParkErrorBoundary extends React.Component<
  ParkErrorBoundaryProps,
  ParkErrorBoundaryState
> {
  constructor(props: ParkErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ParkErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering hiccup',
    };
  }

  componentDidCatch() {
    // Handled gracefully by boundary UI without crashing the page
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onRecover?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/95 px-4 text-[#f8fafc]"
        >
          <div className="rf-glass-panel w-full max-w-md rounded-[28px] p-6 sm:p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#fbbf24]/35 bg-[#fbbf24]/15">
              <Sparkles className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight">
              {this.props.fallbackTitle || 'Christmas Park Needs a Quick Reset'}
            </h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              A temporary graphics or browser hiccup occurred. Tap below to restore your winter stroll safely.
            </p>
            {this.state.errorMessage && (
              <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono-num text-[11px] text-[#94a3b8] truncate">
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={this.handleRecover}
                className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore Christmas Park</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
