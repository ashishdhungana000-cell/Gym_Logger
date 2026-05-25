"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  private handleRefresh = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-lg min-h-[80dvh] flex flex-col items-center justify-center px-4 py-8 text-center">
          <div className="bg-bg-secondary border border-border p-6 rounded-3xl shadow-card w-full space-y-6">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto text-red-500">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-8 h-8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-text-primary">Something went wrong</h2>
              <p className="text-sm text-text-secondary">
                An unexpected error occurred in the application.
              </p>
              {this.state.error && (
                <pre className="text-xs text-red-500 bg-bg-primary p-3 rounded-lg overflow-x-auto text-left max-h-32">
                  {this.state.error.message}
                </pre>
              )}
            </div>

            <button
              onClick={this.handleRefresh}
              className="w-full py-3.5 bg-accent hover:bg-accent-hover text-text-on-accent font-bold rounded-2xl shadow-btn hover:shadow-btn-hover active:scale-95 transition-all flex items-center justify-center space-x-2"
            >
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
