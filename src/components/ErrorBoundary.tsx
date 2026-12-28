import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'Something unexpected went wrong.';
    try {
      const parsed = JSON.parse(message) as { error?: string; operationType?: string; path?: string };
      if (parsed.error) {
        message = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'request'} on ${parsed.path})` : ''}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: Error) {
    console.error('Folio ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F4EE] dark:bg-[#0E0E0F] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-8">
            <p className="text-xs font-mono text-[#B43B1A] mb-2">Unable to load view</p>
            <h1 className="text-2xl font-semibold text-[#14110F] dark:text-white mb-3">
              We ran into a data error
            </h1>
            <p className="text-sm text-[#61564E] dark:text-[#A99E95] leading-relaxed mb-6 break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl transition-colors cursor-pointer"
            >
              Reload Folio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
