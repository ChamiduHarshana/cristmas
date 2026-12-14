import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen ambient-blooms text-[#F4F1EA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-3xl glass-panel p-8 text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#9FB0A9] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 rounded-full bg-[#D4AF37] text-[#070b0a] text-sm font-semibold hover:bg-[#E5C453] transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
