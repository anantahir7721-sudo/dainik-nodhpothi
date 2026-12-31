import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Download,
  RefreshCw,
  Sparkles,
  X,
  CheckCircle2,
  PackageCheck,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";

interface UpdateInfo {
  version: string;
  versionCode?: number;
  notes?: string;
  downloadUrl?: string;
  isApkUpdate: boolean;
}

interface NativeAppInfo {
  versionName: string;
  versionCode: number;
  canRequestPackageInstalls: boolean;
}

interface NativeDownloadedUpdate {
  exists: boolean;
  version: string;
  versionCode: number;
  sizeBytes: number;
  downloading: boolean;
}

interface NativeUpdaterPlugin {
  getAppInfo(): Promise<NativeAppInfo>;
  getDownloadedUpdate(): Promise<NativeDownloadedUpdate>;
  downloadApk(opts: {
    url: string;
    version: string;
    versionCode?: number;
  }): Promise<{ success: boolean; version: string; versionCode: number; sizeBytes: number }>;
  installApk(): Promise<{ status: "installer_launched" | "permission_required" | "missing" }>;
  clearDownloadedApk(): Promise<{ cleared: boolean }>;
  cancelDownload(): Promise<{ cancelled: boolean }>;
  fetchText?(opts: { url: string }): Promise<{ text: string }>;
  addListener(
    eventName: "downloadProgress",
    listenerFunc: (data: { percent: number; receivedBytes: number; totalBytes: number }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const FALLBACK_VERSION = (typeof import.meta !== "undefined" && import.meta.env?.VITE_APP_VERSION) || "1.0.0";
const FALLBACK_VERSION_CODE = Number((typeof import.meta !== "undefined" && import.meta.env?.VITE_APP_VERSION_CODE) || "1");
const GITHUB_REPO = String((typeof import.meta !== "undefined" && import.meta.env?.VITE_GITHUB_REPO) || "").trim();
const FIXED_LATEST_VERSION_URL = GITHUB_REPO
  ? `https://github.com/${GITHUB_REPO}/releases/latest/download/version.json`
  : "";
const FIXED_LATEST_APK_URL = GITHUB_REPO
  ? `https://github.com/${GITHUB_REPO}/releases/latest/download/DailyLessonPlanner-latest.apk`
  : "";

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

function formatBytesMb(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getNativeUpdater(): NativeUpdaterPlugin | null {
  if (typeof window === "undefined") return null;
  try {
    const w = window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: { AppUpdater?: NativeUpdaterPlugin };
      };
    };
    if (
      w.Capacitor &&
      typeof w.Capacitor.isNativePlatform === "function" &&
      w.Capacitor.isNativePlatform() &&
      w.Capacitor.Plugins?.AppUpdater
    ) {
      return w.Capacitor.Plugins.AppUpdater;
    }
  } catch {
    // ignore bridge access errors
  }
  return null;
}

function isNativeCapacitor(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
    if (w.Capacitor && typeof w.Capacitor.isNativePlatform === "function") {
      return w.Capacitor.isNativePlatform();
    }
  } catch {
    // ignore
  }
  return window.location.protocol === "capacitor:" || window.location.protocol === "ionic:";
}

function safeRemoveNativeListener(handle: { remove?: () => unknown } | null): void {
  if (!handle || typeof handle.remove !== "function") return;
  try {
    Promise.resolve(handle.remove()).catch(() => {});
  } catch {
    // ignore cleanup error
  }
}

function isVersionNewer(
  remoteVer: string,
  remoteCode: number,
  currentVer: string,
  currentCode: number
): boolean {
  if (remoteCode > 0 && currentCode > 0 && remoteCode !== currentCode) {
    return remoteCode > currentCode;
  }
  if (remoteVer && currentVer) {
    return compareSemver(remoteVer, currentVer) > 0;
  }
  return false;
}

type UiStatus =
  | "idle"
  | "latest"
  | "available"
  | "downloading"
  | "downloaded"
  | "permission_required"
  | "error";

export const UpdateNotifier: React.FC = () => {
  const [installedVersion, setInstalledVersion] = useState(FALLBACK_VERSION);
  const [installedCode, setInstalledCode] = useState(FALLBACK_VERSION_CODE);
  const [update, setUpdate] = useState<UpdateInfo | null>(null);
  const [status, setStatus] = useState<UiStatus>("idle");
  const [percent, setPercent] = useState(0);
  const [receivedBytes, setReceivedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [downloadedSize, setDownloadedSize] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [showLatestToast, setShowLatestToast] = useState(false);
  const listenerRef = useRef<{ remove: () => Promise<void> } | null>(null);

  const checkUpdates = useCallback(async (manualCheck = false) => {
    const updater = getNativeUpdater();
    let curVer = FALLBACK_VERSION;
    let curCode = FALLBACK_VERSION_CODE;

    if (updater) {
      try {
        const info = await updater.getAppInfo();
        curVer = info.versionName || curVer;
        curCode = Number(info.versionCode || curCode);
        setInstalledVersion(curVer);
        setInstalledCode(curCode);
      } catch {
        // use build-time fallback
      }

      // Check if an APK is already completely downloaded on disk (persists across close/reopen)
      try {
        const dl = await updater.getDownloadedUpdate();
        if (dl.exists) {
          const stillNewer = isVersionNewer(dl.version, dl.versionCode, curVer, curCode);
          if (stillNewer) {
            setUpdate({
              version: dl.version,
              versionCode: dl.versionCode,
              isApkUpdate: true,
            });
            setDownloadedSize(dl.sizeBytes || 0);
            setStatus("downloaded");
            setPercent(100);
            setDismissed(false);
          } else {
            // Update was already installed -> clean up leftover APK!
            await updater.clearDownloadedApk();
            setUpdate(null);
            setStatus("latest");
            if (manualCheck) {
              setShowLatestToast(true);
              setTimeout(() => setShowLatestToast(false), 4000);
            }
            return;
          }
        }
      } catch {
        // continue checking remote
      }
    }

    // 1. Check local/hosted version.json for Web & PWA updates
    if (!isNativeCapacitor()) {
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const remoteCode = Number(data.versionCode || 0);
          const remoteVersion = String(data.version || "");
          if (isVersionNewer(remoteVersion, remoteCode, curVer, curCode)) {
            setUpdate({
              version: remoteVersion || `1.0.${remoteCode}`,
              versionCode: remoteCode,
              notes: data.releaseNotes || "",
              downloadUrl: data.apkUrl || "",
              isApkUpdate: false,
            });
            setStatus("available");
            setDismissed(false);
            return;
          }
        }
      } catch {
        // offline
      }
    }

    // 2. Check ONE fixed GitHub Latest Release URL (no API rate limit; always points to newest APK)
    if (FIXED_LATEST_VERSION_URL) {
      let data: { version?: string; versionCode?: number; releaseNotes?: string; apkUrl?: string } | null = null;

      // On native Android APK, use Java HttpURLConnection (zero CORS, handles redirects cleanly)
      if (updater && typeof updater.fetchText === "function") {
        try {
          const res = await updater.fetchText({
            url: `${FIXED_LATEST_VERSION_URL}?t=${Date.now()}`,
          });
          if (res?.text) {
            data = JSON.parse(res.text);
          }
        } catch {
          // fall back to GitHub API below
        }
      }

      if (data) {
        const remoteVersion = String(data.version || "").replace(/^v/i, "");
        const remoteCode = Number(data.versionCode || 0);
        if (isVersionNewer(remoteVersion, remoteCode, curVer, curCode)) {
          const downloadUrl = data.apkUrl || FIXED_LATEST_APK_URL;
          setUpdate({
            version: remoteVersion,
            versionCode: remoteCode,
            notes: data.releaseNotes || "",
            downloadUrl,
            isApkUpdate: true,
          });
          if (updater) {
            const dl = await updater.getDownloadedUpdate();
            if (dl.exists && dl.version === remoteVersion) {
              setDownloadedSize(dl.sizeBytes || 0);
              setStatus("downloaded");
              setPercent(100);
              setDismissed(false);
              return;
            }
          }
          setStatus((prev) => (prev === "downloading" ? prev : "available"));
          setDismissed(false);
          return;
        }
        setStatus((prev) => (prev === "downloaded" || prev === "downloading" ? prev : "latest"));
        if (manualCheck) {
          setShowLatestToast(true);
          setTimeout(() => setShowLatestToast(false), 4000);
        }
        return;
      }

      // Fallback: GitHub Releases latest API (works with CORS on Web/PWA too)
      try {
        const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
          headers: { Accept: "application/vnd.github+json" },
          cache: "no-store",
        });
        if (res.ok) {
          const release = await res.json();
          const tag = String(release.tag_name || "").replace(/^v/i, "");
          const remoteCodeMatch = tag.match(/\.(\d+)$/);
          const remoteCode = remoteCodeMatch ? Number(remoteCodeMatch[1]) : 0;

          if (isVersionNewer(tag, remoteCode, curVer, curCode)) {
            const assets: Array<{ name: string; browser_download_url: string; size?: number }> =
              Array.isArray(release.assets) ? release.assets : [];
            const apkAsset =
              assets.find((a) => a.name === "DailyLessonPlanner-latest.apk") ||
              assets.find((a) => a.name.toLowerCase().endsWith(".apk")) ||
              null;
            const downloadUrl = FIXED_LATEST_APK_URL || apkAsset?.browser_download_url || release.html_url || "";

            setUpdate((prev) => ({
              version: tag,
              versionCode: remoteCode,
              notes: release.name || release.body || "",
              downloadUrl,
              isApkUpdate: Boolean(isNativeCapacitor() || apkAsset || prev?.isApkUpdate),
            }));

            if (updater) {
              const dl = await updater.getDownloadedUpdate();
              if (dl.exists && dl.version === tag) {
                setDownloadedSize(dl.sizeBytes || 0);
                setStatus("downloaded");
                setPercent(100);
                setDismissed(false);
                return;
              }
            }

            setStatus((prev) => (prev === "downloading" ? prev : "available"));
            setDismissed(false);
            return;
          }
        }
      } catch {
        // offline or rate limited
      }
    }

    // No newer version found -> already on latest!
    setStatus((prev) => (prev === "downloaded" || prev === "downloading" ? prev : "latest"));
    if (manualCheck) {
      setShowLatestToast(true);
      setTimeout(() => setShowLatestToast(false), 4000);
    }
  }, []);

  // Initial check + foreground resume check + manual trigger event + native progress listener
  useEffect(() => {
    let active = true;
    checkUpdates(false);

    const updater = getNativeUpdater();
    if (updater && typeof updater.addListener === "function") {
      try {
        const maybeHandle = updater.addListener("downloadProgress", (data) => {
          if (!data || typeof data !== "object") return;
          setPercent(data.percent >= 0 ? data.percent : 0);
          setReceivedBytes(data.receivedBytes || 0);
          setTotalBytes(data.totalBytes || 0);
        });
        Promise.resolve(maybeHandle)
          .then((handle) => {
            if (handle && typeof handle === "object" && typeof handle.remove === "function") {
              if (!active) {
                safeRemoveNativeListener(handle);
              } else {
                listenerRef.current = handle;
              }
            }
          })
          .catch(() => {});
      } catch {
        // ignore unsupported native progress listener
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkUpdates(false);
      }
    };
    const handleSwUpdate = () => {
      setUpdate({ version: "Latest", isApkUpdate: false });
      setStatus("available");
      setDismissed(false);
    };
    const handleManualCheck = () => {
      setDismissed(false);
      checkUpdates(true);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("app:sw-update-ready", handleSwUpdate);
    window.addEventListener("app:check-update", handleManualCheck);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("app:sw-update-ready", handleSwUpdate);
      window.removeEventListener("app:check-update", handleManualCheck);
      safeRemoveNativeListener(listenerRef.current);
      listenerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDownloadApk = async () => {
    if (!update?.downloadUrl) return;
    setErrorMsg(null);
    setPercent(0);
    setReceivedBytes(0);
    setTotalBytes(0);
    setStatus("downloading");

    const updater = getNativeUpdater();
    if (updater) {
      try {
        const res = await updater.downloadApk({
          url: update.downloadUrl,
          version: update.version,
          versionCode: update.versionCode || 0,
        });
        setDownloadedSize(res.sizeBytes || 0);
        setPercent(100);
        setStatus("downloaded");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("DOWNLOAD_CANCELLED")) {
          setStatus("available");
        } else {
          setErrorMsg("APK ડાઉનલોડ કરવામાં સમસ્યા આવી. ઇન્ટરનેટ તપાસી ફરી પ્રયત્ન કરો.");
          setStatus("error");
        }
      }
      return;
    }

    // Web browser fallback: stream download with real % progress and save APK file
    try {
      const res = await fetch(update.downloadUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentLength = Number(res.headers.get("content-length") || 0);
      setTotalBytes(contentLength);

      const reader = res.body?.getReader();
      if (!reader) {
        window.location.href = update.downloadUrl;
        setStatus("available");
        return;
      }

      const chunks: BlobPart[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.length;
          setReceivedBytes(received);
          if (contentLength > 0) {
            setPercent(Math.min(100, Math.round((received / contentLength) * 100)));
          }
        }
      }

      const blob = new Blob(chunks, { type: "application/vnd.android.package-archive" });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `DailyLessonPlanner-v${update.version}.apk`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);

      setDownloadedSize(received);
      setPercent(100);
      setStatus("downloaded");
    } catch {
      // Fallback to direct browser link if CORS blocks fetch progress
      const a = document.createElement("a");
      a.href = update.downloadUrl;
      a.download = `DailyLessonPlanner-v${update.version}.apk`;
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setStatus("available");
    }
  };

  const handleInstallApk = async () => {
    setErrorMsg(null);
    const updater = getNativeUpdater();
    if (!updater) {
      if (update?.downloadUrl) {
        const a = document.createElement("a");
        a.href = update.downloadUrl;
        a.download = `DailyLessonPlanner-v${update.version}.apk`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      return;
    }

    try {
      const res = await updater.installApk();
      if (res.status === "permission_required") {
        setStatus("permission_required");
      } else if (res.status === "missing") {
        setStatus("available");
        setErrorMsg("ડાઉનલોડ કરેલી APK ફાઈલ મળી નથી. કૃપા કરીને ફરી ડાઉનલોડ કરો.");
      }
    } catch {
      setErrorMsg("ઇન્સ્ટોલર ખોલવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયત્ન કરો.");
      setStatus("error");
    }
  };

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
      // proceed
    }
    window.location.reload();
  };

  // Manual "You are on latest version" toast
  if (showLatestToast && status === "latest") {
    return (
      <div className="no-print sticky top-0 z-50 w-full bg-emerald-600 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-amber-200 shrink-0" />
            <span>આ લેટેસ્ટ વર્ઝન છે! (v{installedVersion})</span>
          </div>
          <button
            type="button"
            onClick={() => setShowLatestToast(false)}
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (!update || dismissed || status === "idle" || status === "latest") return null;

  return (
    <div className="no-print sticky top-0 z-50 w-full bg-gradient-to-r from-indigo-900 via-indigo-800 to-teal-700 text-white shadow-xl border-b border-white/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-bold min-w-0">
            {status === "downloaded" ? (
              <PackageCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : status === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            ) : status === "permission_required" ? (
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span className="truncate">
              {status === "downloading" &&
                `અપડેટ ડાઉનલોડ થઈ રહ્યું છે... ${percent}% (${formatBytesMb(receivedBytes)}${
                  totalBytes > 0 ? ` / ${formatBytesMb(totalBytes)}` : ""
                })`}
              {status === "downloaded" &&
                `v${update.version} ડાઉનલોડ થયેલ છે${
                  downloadedSize > 0 ? ` (${formatBytesMb(downloadedSize)})` : ""
                } — હવે Install કરો!`}
              {status === "permission_required" &&
                `પહેલા 'Install unknown apps' મંજૂરી ચાલુ કરો, પછી ફરી Install દબાવો.`}
              {status === "error" && (errorMsg || "અપડેટ કરવામાં સમસ્યા આવી.")}
              {status === "available" &&
                `નવું અપડેટ ઉપલબ્ધ છે! (v${update.version}) • હાલનું: v${installedVersion}`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {status === "available" && update.isApkUpdate && update.downloadUrl && (
              <button
                type="button"
                onClick={handleDownloadApk}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                ડાઉનલોડ કરો
              </button>
            )}

            {status === "available" && !update.isApkUpdate && (
              <button
                type="button"
                onClick={handleWebUpdate}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                હવે અપડેટ કરો
              </button>
            )}

            {(status === "downloaded" || status === "permission_required") && (
              <button
                type="button"
                onClick={handleInstallApk}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs shadow transition cursor-pointer"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                ઇન્સ્ટોલ કરો (Install)
              </button>
            )}

            {status === "error" && (
              <button
                type="button"
                onClick={handleDownloadApk}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                ફરી પ્રયત્ન કરો
              </button>
            )}

            {status !== "downloading" && (
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label="બંધ કરો"
                className="p-1 rounded-lg hover:bg-white/15 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Live % Progress Bar while downloading */}
        {status === "downloading" && (
          <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-300 via-amber-400 to-emerald-400 transition-all duration-150 ease-out"
              style={{ width: `${Math.max(4, percent)}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
