import React, { useState, useEffect } from 'react';
import { ClipboardList, CheckCircle2, AlertCircle, Loader2, ExternalLink, ShieldCheck } from 'lucide-react';
import { signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

interface NativeAuthBridgeProps {
  intent: 'teacher' | 'admin';
  stateParam: string;
}

export const NativeAuthBridge: React.FC<NativeAuthBridgeProps> = ({ intent, stateParam }) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deepLinkUrl, setDeepLinkUrl] = useState<string | null>(null);

  const buildDeepLink = (idToken: string) => {
    const safeIntent = encodeURIComponent(intent || 'teacher');
    const safeState = encodeURIComponent(stateParam || '');
    return `dailylessonplanner://auth#id_token=${encodeURIComponent(idToken)}&intent=${safeIntent}&state=${safeState}`;
  };

  const finishWithToken = (idToken: string) => {
    const url = buildDeepLink(idToken);
    setDeepLinkUrl(url);
    try {
      window.location.href = url;
    } catch {
      // user can tap the button manually
    }
  };

  useEffect(() => {
    let active = true;
    getRedirectResult(auth)
      .then((res) => {
        if (!active || !res) return;
        const cred = GoogleAuthProvider.credentialFromResult(res);
        if (cred?.idToken) {
          finishWithToken(cred.idToken);
        } else {
          setErrorMsg('Google ID ટોકન મળ્યો નથી. કૃપા કરીને ફરી પ્રયત્ન કરો.');
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error('Bridge redirect result failed:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePopupLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const cred = GoogleAuthProvider.credentialFromResult(res);
      if (!cred?.idToken) {
        setErrorMsg('Google ID ટોકન મળ્યો નથી. કૃપા કરીને ફરી પ્રયત્ન કરો.');
        return;
      }
      finishWithToken(cred.idToken);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          setErrorMsg('પોપઅપ બ્લોક છે. કૃપા કરીને Chrome માં ફરી પ્રયત્ન કરો.');
        }
      } else if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google લોગિન વિન્ડો બંધ થઈ ગઈ. ફરી પ્રયત્ન કરો.');
      } else {
        setErrorMsg('Google લોગિન કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-900 text-amber-300 flex items-center justify-center shadow-md">
          {intent === 'admin' ? <ShieldCheck className="w-7 h-7" /> : <ClipboardList className="w-7 h-7" />}
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-slate-900 font-display">
            {intent === 'admin' ? 'એડમિન Google લોગિન' : 'દૈનિક આયોજન પોથી લોગિન'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            લોગિન પૂર્ણ થતા જ તમે આપમેળે Android એપમાં પાછા જતા રહેશો.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2 text-left">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {deepLinkUrl ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-bold flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>લોગિન સફળ થયું! એપ ખૂલી રહી છે...</span>
            </div>
            <a
              href={deepLinkUrl}
              className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              એપમાં પાછા જાઓ (Open App)
            </a>
          </div>
        ) : (
          <button
            type="button"
            disabled={loading}
            onClick={handlePopupLogin}
            className="w-full py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm sm:text-base shadow-lg flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5 text-amber-300" />}
            <span>{loading ? 'લોગિન થઈ રહ્યું છે...' : 'Google સાથે લોગિન કરો'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
