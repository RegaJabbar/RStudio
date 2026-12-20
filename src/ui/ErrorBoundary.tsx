import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('RStudio runtime error boundary caught:', error, errorInfo);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-[100dvh] w-full items-center justify-center bg-zinc-50 p-6 text-zinc-950 dark:bg-[#09090B] dark:text-zinc-100">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-xl dark:border-zinc-800 dark:bg-[#141418]">
          <img
            src="/assets/aistudio/rstudio_icon.png"
            alt="RStudio"
            className="mx-auto mb-4 h-12 w-12 object-contain"
          />
          <h1 className="text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Something went wrong
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            RStudio caught a temporary error while running offline. Your saved projects stay on this device.
          </p>
          {this.state.errorMessage ? (
            <p className="mt-3 break-words rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-mono text-zinc-600 dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-400">
              {this.state.errorMessage}
            </p>
          ) : null}
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-500 active:bg-cyan-700 dark:bg-cyan-500 dark:text-zinc-950 dark:hover:bg-cyan-400"
          >
            Reload RStudio
          </button>
        </div>
      </div>
    );
  }
}
