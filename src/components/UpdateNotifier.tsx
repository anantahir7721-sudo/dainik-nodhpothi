import React, { useEffect, useState } from "react";
import { Download, RefreshCw, Sparkles, X } from "lucide-react";

interface UpdateInfo {
  version: string;
  versionCode?: number;
  notes?: string;
  downloadUrl?: string;
  isApkUpdate: boolean;
}

const CURRENT_VERSION = import.meta.env.VITE_APP_VERSION || "1.0.0";
const CURRENT_VERSION_CODE = Number(import.meta.env.VITE_APP_VERSION_CODE || "1");
const GITHUB_REPO = (import.meta.env.VITE_GITHUB_REPO || "").trim();

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function isNativeCapacitor(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
  if (w.Capacitor && typeof w.Capacitor.isNativePlatform === "function") {
    return w.Capacitor.isNativePlatform();
  }
  return window.location.protocol === "capacitor:" || window.location.protocol === "ionic:";
}

export const UpdateNotifier: React.FC = () => {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkUpdates = async () => {
      // 1. Check local/hosted version.json for Web & PWA updates
      if (!isNativeCapacitor()) {
        try {
          const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            const remoteCode = Number(data.versionCode || 0);
            const remoteVersion = String(data.version || "");
            const isNewer =
              (remoteCode > 0 && remoteCode > CURRENT_VERSION_CODE) ||
              (remoteVersion && compareSemver(remoteVersion, CURRENT_VERSION) > 0);

            if (isNewer && !cancelled) {
              setUpdate({
                version: remoteVersion || `1.0.${remoteCode}`,
                versionCode: remoteCode,
                notes: data.releaseNotes || "",
                downloadUrl: "",
                isApkUpdate: false,
              });
              return;
            }
          }
        } catch {
          // Offline or no network — silently ignore
        }
      }

      // 2. Check GitHub Releases latest API for native Android APK updates (when repo configured by CI)
      if (GITHUB_REPO) {
        try {
          const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
            headers: { Accept: "application/vnd.github+json" },
            cache: "no-store",
          });
          if (res.ok) {
            const release = await res.json();
            const tag = String(release.tag_name || "").replace(/^v/i, "");
            if (tag && compareSemver(tag, CURRENT_VERSION) > 0) {
              const assets: Array<{ name: string; browser_download_url: string }> = Array.isArray(release.assets)
                ? release.assets
                : [];
              const apkAsset =
                assets.find((a) => a.name.toLowerCase().endsWith(".apk")) || null;
              const downloadUrl = apkAsset?.browser_download_url || release.html_url || "";

              if (!cancelled && (isNativeCapacitor() || apkAsset)) {
                setUpdate({
                  version: tag,
                  notes: release.name || release.body || "",
                  downloadUrl,
                  isApkUpdate: true,
                });
              }
            }
          }
        } catch {
          // Offline or rate-limited — silently ignore
        }
      }
    };

    checkUpdates();

    // Re-check whenever user brings app back to foreground on Android/tablet/desktop
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkUpdates();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Also detect newly installed Service Worker
    const handleSwUpdate = () => {
      if (!cancelled) {
        setUpdate({
          version: "Latest",
          isApkUpdate: false,
        });
      }
    };
    window.addEventListener("app:sw-update-ready", handleSwUpdate);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("app:sw-update-ready", handleSwUpdate);
    };
  }, []);

  const handleWebUpdate = async () => {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
        await reg?.update();
      }
    } catch {
      // Proceed to reload regardless
    }
    window.location.reload();
  };

  if (!update || dismissed) return null;

  return (
    <div className="no-print sticky top-0 z-50 w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white shadow-lg border-b border-white/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-bold min-w-0">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="truncate">
            નવું અપડેટ ઉપલબ્ધ છે! (v{update.version})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {update.isApkUpdate && update.downloadUrl ? (
            <a
              href={update.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              APK અપડેટ ડાઉનલોડ કરો
            </a>
          ) : (
            <button
              type="button"
              onClick={handleWebUpdate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              હવે અપડેટ કરો
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="બંધ કરો"
            className="p-1 rounded-lg hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
