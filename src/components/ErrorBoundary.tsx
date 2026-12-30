import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: ErrorBoundaryProps;
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'અજાણી ભૂલ આવી છે.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'એપમાં થોડી તકનીકી સમસ્યા આવી છે. કૃપા કરીને પેજ ફરીથી લોડ કરો.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error && String(parsed.error).includes('permission')) {
          friendlyMsg = 'તમારા એકાઉન્ટને આ માહિતી માટે પરવાનગી નથી અથવા સત્ર પૂર્ણ થયું છે. ફરીથી લોગિન કરો.';
        } else if (parsed?.error && String(parsed.error).includes('Quota exceeded')) {
          friendlyMsg = 'આજની ડેટાબેઝ ક્વોટા મર્યાદા પૂર્ણ થઈ ગઈ છે. કૃપા કરીને આવતીકાલે ફરી પ્રયત્ન કરો.';
        }
      } catch {
        // non-JSON error message
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
          <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 shadow-lg p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">એપમાં સમસ્યા આવી</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{friendlyMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              ફરીથી લોડ કરો
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
