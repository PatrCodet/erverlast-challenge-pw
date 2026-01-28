'use client';

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-dark-900 p-6 fixed inset-0 z-[9999]">
          <div className="max-w-md w-full bg-dark-800 rounded-2xl border border-dark-700 p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-500/20 mb-6">
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>

            <h1 className="text-xl font-semibold text-dark-100 mb-2">
              Something went wrong
            </h1>

            <p className="text-dark-400 text-sm mb-6">
              An unexpected error occurred. You can try again or reload the app.
            </p>

            {this.state.error && (
              <div className="bg-dark-900 rounded-lg p-3 mb-6 text-left">
                <p className="text-xs font-mono text-red-400 break-all">
                  {this.state.error.message}
                </p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={this.handleRetry}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-dark-700 hover:bg-dark-600 rounded-lg text-dark-200 font-medium transition-colors"
              >
                Try Again
              </button>

              <button
                onClick={this.handleReload}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-accent-500 hover:bg-accent-600 rounded-lg text-white font-medium transition-colors"
              >
                <RefreshCw size={16} />
                Reload App
              </button>
            </div>
          </div>

          <p className="mt-6 text-xs text-dark-600">
            If this keeps happening, please restart the application.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}
