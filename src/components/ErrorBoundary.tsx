import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const LOCAL_CACHE_KEYS = [
  'saved_lesson_plans',
  'lp_bulk_generated_plans',
  'lp_master_timetable_v1',
  'lp_teacher_leaves_2026',
  'lp_subjects',
];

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

  private handleResetCacheAndReload = () => {
    try {
      for (const key of LOCAL_CACHE_KEYS) {
        localStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'એપમાં થોડી તકનીકી સમસ્યા આવી છે. કૃપા કરીને પેજ ફરીથી લોડ કરો.';
      const rawError = String(this.state.errorMessage || '').trim();
      try {
        const parsed = JSON.parse(rawError);
        if (parsed?.error && String(parsed.error).includes('permission')) {
          friendlyMsg = 'તમારા એકાઉન્ટને આ માહિતી માટે પરવાનગી નથી અથવા સત્ર પૂર્ણ થયું છે. ફરીથી લોગિન કરો.';
        } else if (parsed?.error && String(parsed.error).includes('Quota exceeded')) {
          friendlyMsg = 'આજની ડેટાબેઝ ક્વોટા મર્યાદા પૂર્ણ થઈ ગઈ છે. કૃપા કરીને આવતીકાલે ફરી પ્રયત્ન કરો.';
        }
      } catch {
        // non-JSON error message
      }

      const shortDetail = rawError ? rawError.slice(0, 220) : '';

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
          <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 shadow-lg p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">એપમાં સમસ્યા આવી</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{friendlyMsg}</p>

            {shortDetail && (
              <div className="rounded-xl bg-slate-100 border border-slate-200 px-3 py-2 text-left">
                <p className="text-[10px] font-bold text-slate-500 mb-0.5">ભૂલની વિગત:</p>
                <p className="text-[11px] font-mono text-rose-700 break-words leading-snug">
                  {shortDetail}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                ફરીથી લોડ કરો
              </button>
              <button
                type="button"
                onClick={this.handleResetCacheAndReload}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer"
                title="તમારું લોગિન અને ક્લાઉડ ડેટા સુરક્ષિત રહેશે"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                કેશ સાફ કરીને ફરી ખોલો
              </button>
              <p className="text-[10px] text-slate-400 leading-snug">
                નોંધ: કેશ સાફ કરવાથી તમારું Google લોગિન કે એકાઉન્ટ ડેટા ડિલીટ નહીં થાય.
              </p>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
