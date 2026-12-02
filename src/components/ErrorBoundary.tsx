import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertOctagon, RotateCcw, ShieldAlert } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Metropolis Twin Uncaught Error Boundary Catch:", error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    try {
      localStorage.setItem("metropolis_active_tab", "home");
    } catch {
      // ignore
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = window.location.pathname;
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col items-center justify-center p-6 select-none font-sans">
          <div className="max-w-md w-full bg-slate-900/90 border border-rose-500/40 rounded-2xl p-6 shadow-2xl shadow-rose-950/30 backdrop-blur-xl flex flex-col items-center text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <ShieldAlert className="w-8 h-8 animate-pulse" />
            </div>

            <div className="space-y-1">
              <h1 className="text-lg font-bold text-white tracking-wide uppercase">
                Display Safety Interceptor
              </h1>
              <p className="text-xs text-slate-400">
                A component encountered an unhandled exception. The session has been protected to prevent system crash.
              </p>
            </div>

            {this.state.error && (
              <div className="w-full bg-black/50 border border-slate-800 rounded-xl p-3 text-left font-mono text-xs text-rose-300/90 overflow-x-auto max-h-32">
                <div className="text-[10px] text-slate-500 uppercase font-bold mb-1 flex items-center gap-1">
                  <AlertOctagon className="w-3 h-3 text-rose-500" /> Trace:
                </div>
                {this.state.error.message || "Unknown Runtime Exception"}
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold text-xs transition-all shadow-lg shadow-cyan-950/40 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset & Return to Command Center
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
