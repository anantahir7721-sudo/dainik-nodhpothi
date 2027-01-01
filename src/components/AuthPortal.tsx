import React, { useState } from 'react';
import {
  ClipboardList,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  QrCode,
  CalendarDays,
  AlertCircle,
  Loader2,
  UserCheck,
  LogOut,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  signInWithCredential,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { SUBJECT_PRICE_INR, DEMO_DAYS } from '../utils/accessControl';
import firebaseConfig from '../../firebase-applet-config.json';

const DEFAULT_AUTH_BRIDGE_URL =
  import.meta.env.VITE_WEB_AUTH_BRIDGE_URL ||
  'https://ais-pre-he5o5swgitvnn7amut3iib-908899511909.asia-southeast1.run.app';

const WEB_OAUTH_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID ||
  (firebaseConfig as { oAuthClientId?: string }).oAuthClientId ||
  '';

interface NativeGoogleSignInResult {
  idToken?: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
}

interface NativeAuthPlugin {
  nativeGoogleSignIn?: (opts: { serverClientId: string }) => Promise<NativeGoogleSignInResult>;
  nativeGoogleSignOut?: () => Promise<{ signedOut: boolean }>;
  openExternalUrl?: (opts: { url: string }) => Promise<{ opened: boolean }>;
  getLaunchAuthUrl?: () => Promise<{ url: string }>;
  addListener?: (
    eventName: 'nativeAuthCallback',
    cb: (data: { url: string }) => void
  ) => Promise<{ remove: () => Promise<void> }>;
}

function getNativeAuthPlugin(): NativeAuthPlugin | null {
  if (typeof window === 'undefined') return null;
  try {
    const w = window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { AppUpdater?: NativeAuthPlugin } };
    };
    const isNative =
      typeof w.Capacitor?.isNativePlatform === 'function' && w.Capacitor.isNativePlatform();
    const plugin = w.Capacitor?.Plugins?.AppUpdater;
    if (
      isNative &&
      plugin &&
      (typeof plugin.nativeGoogleSignIn === 'function' ||
        typeof plugin.openExternalUrl === 'function')
    ) {
      return plugin;
    }
  } catch {
    // ignore bridge access errors
  }
  return null;
}

function safeCallPluginMethod<T>(fn: (() => unknown) | undefined): Promise<T | undefined> {
  if (typeof fn !== 'function') return Promise.resolve(undefined);
  try {
    return Promise.resolve(fn() as T | Promise<T>);
  } catch (err) {
    return Promise.reject(err);
  }
}

function safeRemoveHandle(handle: { remove?: () => unknown } | null): void {
  if (!handle || typeof handle.remove !== 'function') return;
  try {
    Promise.resolve(handle.remove()).catch(() => {});
  } catch {
    // ignore listener cleanup errors
  }
}

function generateStateToken(): string {
  try {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }
}

interface AuthPortalProps {
  adminAccessDeniedMessage?: string | null;
  currentEmail?: string | null;
  onModeSelected?: (mode: 'teacher' | 'admin') => void;
  onClearNotice?: () => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  adminAccessDeniedMessage,
  currentEmail,
  onModeSelected,
  onClearNotice,
}) => {
  const [activeTab, setActiveTab] = useState<'teacher' | 'admin'>('teacher');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [showBrowserFallback, setShowBrowserFallback] = useState(false);

  // Process deep-link callback returned from Chrome inside native Android APK
  const handleNativeAuthUrl = React.useCallback(
    async (rawUrl: string) => {
      if (!rawUrl || !rawUrl.startsWith('dailylessonplanner://auth')) return;
      const hashIdx = rawUrl.indexOf('#');
      const queryIdx = rawUrl.indexOf('?');
      const paramStr =
        hashIdx >= 0 ? rawUrl.slice(hashIdx + 1) : queryIdx >= 0 ? rawUrl.slice(queryIdx + 1) : '';
      const params = new URLSearchParams(paramStr);
      const idToken = params.get('id_token') || '';
      const returnedState = params.get('state') || '';
      const intent = params.get('intent') === 'admin' ? 'admin' : 'teacher';

      let expectedState = '';
      try {
        expectedState = localStorage.getItem('lp_native_auth_state') || '';
        localStorage.removeItem('lp_native_auth_state');
      } catch {
        // ignore
      }

      if (!idToken) {
        setErrorMsg('Google લોગિન ટોકન મળ્યો નથી. કૃપા કરીને ફરી પ્રયત્ન કરો.');
        return;
      }
      if (expectedState && returnedState !== expectedState) {
        setErrorMsg('સુરક્ષા ચકાસણી નિષ્ફળ ગઈ. કૃપા કરીને ફરીથી લોગિન કરો.');
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        try {
          sessionStorage.setItem('lp_login_intent', intent);
        } catch {
          // ignore
        }
        await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
        if (onClearNotice) onClearNotice();
        if (onModeSelected) onModeSelected(intent);
      } catch (err) {
        console.error('Native credential sign-in failed:', err);
        setErrorMsg('Google લોગિન પૂર્ણ કરવામાં સમસ્યા આવી. ફરી પ્રયત્ન કરો.');
      } finally {
        setLoading(false);
      }
    },
    [onClearNotice, onModeSelected]
  );

  // Pick up native deep-link auth OR web redirect login result on mount
  React.useEffect(() => {
    let active = true;
    const nativePlugin = getNativeAuthPlugin();
    let handle: { remove?: () => unknown } | null = null;

    if (nativePlugin) {
      if (typeof nativePlugin.getLaunchAuthUrl === 'function') {
        safeCallPluginMethod<{ url?: string }>(() => nativePlugin.getLaunchAuthUrl?.())
          .then((res) => {
            if (active && res?.url) {
              handleNativeAuthUrl(res.url);
            }
          })
          .catch(() => {});
      }

      if (typeof nativePlugin.addListener === 'function') {
        safeCallPluginMethod<{ remove?: () => unknown }>(() =>
          nativePlugin.addListener?.('nativeAuthCallback', (data) => {
            if (active && data?.url) {
              handleNativeAuthUrl(data.url);
            }
          })
        )
          .then((h) => {
            if (h && typeof h === 'object' && typeof h.remove === 'function') {
              if (!active) {
                safeRemoveHandle(h);
              } else {
                handle = h;
              }
            }
          })
          .catch(() => {});
      }
    } else {
      getRedirectResult(auth)
        .then((res) => {
          if (!active || !res?.user) return;
          const storedIntent = sessionStorage.getItem('lp_login_intent');
          if (storedIntent === 'admin' || storedIntent === 'teacher') {
            if (onModeSelected) onModeSelected(storedIntent);
          }
        })
        .catch((err: unknown) => {
          if (!active) return;
          const code = (err as { code?: string })?.code || '';
          if (code) {
            setErrorMsg(`લોગિન પૂર્ણ ન થયું (${code}). કૃપા કરીને Chrome બ્રાઉઝરમાં ફરી પ્રયત્ન કરો.`);
          }
        });
    }

    return () => {
      active = false;
      safeRemoveHandle(handle);
    };
  }, [handleNativeAuthUrl, onModeSelected]);

  const openExternalBrowserAuth = async (mode: 'teacher' | 'admin') => {
    const nativePlugin = getNativeAuthPlugin();
    if (!nativePlugin || typeof nativePlugin.openExternalUrl !== 'function') return;
    const state = generateStateToken();
    try {
      localStorage.setItem('lp_native_auth_state', state);
    } catch {
      // ignore
    }
    const bridgeUrl = `${DEFAULT_AUTH_BRIDGE_URL}/?native_auth=1&intent=${encodeURIComponent(
      mode
    )}&state=${encodeURIComponent(state)}`;
    setLoading(true);
    try {
      await safeCallPluginMethod(() => nativePlugin.openExternalUrl?.({ url: bridgeUrl }));
    } catch {
      setErrorMsg('બ્રાઉઝર ખોલવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async (mode: 'teacher' | 'admin') => {
    setErrorMsg(null);
    setShowRedirectFallback(false);
    setShowBrowserFallback(false);
    try {
      sessionStorage.setItem('lp_login_intent', mode);
    } catch {
      // ignore storage errors
    }

    // Native Android APK: prefer true in-app Google Account Picker (NO Chrome browser opened!)
    const nativePlugin = getNativeAuthPlugin();
    if (nativePlugin) {
      if (typeof nativePlugin.nativeGoogleSignIn === 'function' && WEB_OAUTH_CLIENT_ID) {
        setLoading(true);
        try {
          const res = await safeCallPluginMethod<NativeGoogleSignInResult>(() =>
            nativePlugin.nativeGoogleSignIn?.({ serverClientId: WEB_OAUTH_CLIENT_ID })
          );
          if (!res?.idToken) {
            throw new Error('NO_ID_TOKEN');
          }
          await signInWithCredential(auth, GoogleAuthProvider.credential(res.idToken));
          if (onClearNotice) onClearNotice();
          if (onModeSelected) onModeSelected(mode);
        } catch (err: unknown) {
          const rawCode = String((err as { code?: string | number })?.code || '');
          const rawMsg = String((err as { message?: string })?.message || '');
          if (rawCode === '12501' || rawMsg.toLowerCase().includes('cancel')) {
            setErrorMsg('Google લોગિન રદ કરવામાં આવ્યું. લોગિન કરવા ફરી બટન દબાવો.');
          } else if (rawCode === '10' || rawMsg.includes('(10)') || rawMsg.includes('SHA-1')) {
            setShowBrowserFallback(true);
            setErrorMsg(
              'એપની અંદર સીધા લોગિન માટે Firebase Console માં Android એપનો SHA-1 ઉમેરવો જરૂરી છે (GitHub Actions Build Summary માં SHA-1 આપેલ છે). હાલમાં નીચેના વૈકલ્પિક બટનથી લોગિન કરી શકો છો.'
            );
          } else {
            setShowBrowserFallback(true);
            setErrorMsg(
              'સીધા Google લોગિનમાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો અથવા નીચેના વૈકલ્પિક બટનથી લોગિન કરો.'
            );
          }
          console.error('Native in-app Google Sign-In failed:', err);
        } finally {
          setLoading(false);
        }
        return;
      }

      // Older APK build without nativeGoogleSignIn -> show hint and fall back to external auth
      await openExternalBrowserAuth(mode);
      return;
    }

    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      if (onClearNotice) onClearNotice();
      if (onModeSelected) onModeSelected(mode);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google લોગિન વિન્ડો બંધ થઈ ગઈ. કૃપા કરીને ફરી પ્રયત્ન કરો.');
      } else if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        setShowRedirectFallback(true);
        setErrorMsg('આ બ્રાઉઝરે પોપઅપ બ્લોક કર્યું છે. નીચેના "બીજી રીતથી લોગિન કરો" બટન પર ક્લિક કરો.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          'આ વેબસાઇટ ડોમેન Firebase માં મંજૂર નથી. Firebase Console → Authentication → Settings → Authorized domains માં ડોમેન ઉમેરો.'
        );
      } else {
        setShowRedirectFallback(true);
        setErrorMsg(
          'Google લોગિન પોપઅપમાં સમસ્યા આવી ("invalid action" જેવી ભૂલ હોય તો Chrome ના સાદા ટેબમાં ખોલો અથવા નીચેનું Redirect બટન વાપરો).'
        );
      }
      console.error('Google Sign-In failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRedirectFallback = async (mode: 'teacher' | 'admin') => {
    setErrorMsg(null);
    try {
      sessionStorage.setItem('lp_login_intent', mode);
    } catch {
      // ignore
    }
    setLoading(true);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      console.error('Redirect Sign-In failed:', err);
      setErrorMsg('Redirect લોગિન શરૂ કરવામાં સમસ્યા આવી. કૃપા કરીને Chrome માં ફરી પ્રયત્ન કરો.');
      setLoading(false);
    }
  };

  const handleSignOutCurrent = async () => {
    setLoading(true);
    try {
      const nativePlugin = getNativeAuthPlugin();
      if (nativePlugin && typeof nativePlugin.nativeGoogleSignOut === 'function') {
        await safeCallPluginMethod(() => nativePlugin.nativeGoogleSignOut?.()).catch(() => {});
      }
      await signOut(auth);
      try {
        sessionStorage.removeItem('lp_login_intent');
      } catch {
        // ignore
      }
      if (onClearNotice) onClearNotice();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 flex items-start sm:items-center justify-center p-3 sm:p-6 pt-8 pb-8 safe-top safe-bottom font-sans overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden shadow-2xl border border-white/15 bg-white"
      >
        {/* Left Feature Highlights (shown below login form on mobile) */}
        <div className="order-2 lg:order-1 lg:col-span-5 bg-gradient-to-br from-blue-700 via-indigo-800 to-indigo-950 text-white p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <ClipboardList className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold font-display tracking-tight">
                  દૈનિક આયોજન પોથી
                </h1>
                <p className="text-xs text-indigo-200 font-medium">
                  ગુજરાતના શિક્ષકો માટે સરળ ૮-તાસ પ્લાનર
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs sm:text-sm">
              <div className="flex items-start gap-3 bg-white/10 border border-white/10 p-3 rounded-2xl">
                <Sparkles className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">૧-વખતનો ફ્રી ડેમો</div>
                  <div className="text-indigo-100/90 text-xs mt-0.5">
                    કોઈ પણ ૧ વિષય માટે {DEMO_DAYS} દિવસ (૧ અઠવાડિયું) સંપૂર્ણ ફ્રી વાપરો.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/10 border border-white/10 p-3 rounded-2xl">
                <QrCode className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">ફક્ત ₹{SUBJECT_PRICE_INR} / વિષય</div>
                  <div className="text-indigo-100/90 text-xs mt-0.5">
                    UPI QR સ્કેન કરી પેમેન્ટ સ્ક્રીનશોટ મોકલો, એડમિન તુરંત વિષય અનલોક કરશે.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/10 border border-white/10 p-3 rounded-2xl">
                <CalendarDays className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">ઓટો PDF, તાલીમ શિફ્ટ & માસવાર</div>
                  <div className="text-indigo-100/90 text-xs mt-0.5">
                    A4 પ્રિન્ટ, ટાઈમ-ટેબલ, રજા/તાલીમ ઓટો શિફ્ટ અને સ્માર્ટ કોર્સ પૂર્ણતા.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15 text-[11px] text-indigo-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>સુરક્ષિત Google એકાઉન્ટ દ્વારા ઝડપી અને સરળ પ્રવેશ</span>
          </div>
        </div>

        {/* Right Login Form (shown FIRST on mobile so button is immediately visible) */}
        <div className="order-1 lg:order-2 lg:col-span-7 p-5 sm:p-8 flex flex-col justify-center bg-white text-slate-800">
          {/* Switch Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab('teacher');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'teacher'
                  ? 'bg-white text-indigo-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              શિક્ષક લોગિન
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-indigo-900 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              એડમિન લોગિન
            </button>
          </div>

          {adminAccessDeniedMessage && (
            <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span className="font-bold leading-relaxed">{adminAccessDeniedMessage}</span>
              </div>
              {currentEmail && (
                <button
                  type="button"
                  onClick={handleSignOutCurrent}
                  className="self-start inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {currentEmail} માંથી લોગઆઉટ કરો
                </button>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-bold space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {showBrowserFallback && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => openExternalBrowserAuth(activeTab)}
                  className="px-3.5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 min-h-[44px]"
                >
                  બ્રાઉઝર દ્વારા લોગિન કરો (વૈકલ્પિક)
                </button>
              )}
              {showRedirectFallback && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleRedirectFallback(activeTab)}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 min-h-[44px]"
                >
                  બીજી રીતથી લોગિન કરો (Redirect)
                </button>
              )}
            </div>
          )}

          {activeTab === 'teacher' ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-display">
                  સ્વાગત છે!
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  તમારા Google એકાઉન્ટથી ૧-ક્લિકમાં લોગિન કરો અને આજનું દૈનિક આયોજન શરૂ કરો.
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleGoogleSignIn('teacher')}
                className="w-full py-3.5 px-5 rounded-2xl bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-indigo-400 shadow-sm flex items-center justify-center gap-3 text-sm sm:text-base font-extrabold text-slate-800 transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                <span>{loading ? 'લોગિન થઈ રહ્યું છે...' : 'Google સાથે લોગિન કરો'}</span>
              </button>

              <div className="bg-indigo-50/80 border border-indigo-100 rounded-2xl p-4 space-y-2 text-xs text-indigo-950">
                <p className="font-extrabold">કેવી રીતે કામ કરે છે?</p>
                <ol className="list-decimal list-inside space-y-1 text-indigo-900/90 font-medium">
                  <li>Google એકાઉન્ટથી લોગિન કરો</li>
                  <li>૧ વિષય પસંદ કરી {DEMO_DAYS} દિવસનો ફ્રી ડેમો લો (ફક્ત ૧ વાર)</li>
                  <li>વધારાના વિષય અથવા ડેમો પછી ₹{SUBJECT_PRICE_INR}/વિષય UPI QR થી પેમેન્ટ કરો</li>
                </ol>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 font-display flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-indigo-700" />
                  એડમિન પેનલ પ્રવેશ
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  માન્ય એડમિન Google એકાઉન્ટથી લોગિન કરો — પેમેન્ટ સ્ક્રીનશોટ ચકાસો અને કોઈ પણ શિક્ષક માટે કોઈ પણ વિષય અનલોક કરો.
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleGoogleSignIn('admin')}
                className="w-full py-3.5 px-5 rounded-2xl bg-indigo-900 hover:bg-indigo-800 text-white shadow-md flex items-center justify-center gap-3 text-sm sm:text-base font-extrabold transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-amber-300" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
                )}
                <span>{loading ? 'ચકાસણી થઈ રહી છે...' : 'એડમિન તરીકે Google લોગિન કરો'}</span>
              </button>

              <p className="text-[11px] text-slate-500 font-medium leading-relaxed text-center">
                સુરક્ષા માટે એડમિન પ્રવેશ ફક્ત અધિકૃત Google એકાઉન્ટ પૂરતો મર્યાદિત છે.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
