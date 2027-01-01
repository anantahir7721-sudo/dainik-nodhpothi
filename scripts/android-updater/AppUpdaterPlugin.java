package com.gujarat.dailylessonplanner;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final String PREFS_NAME = "lp_updater_prefs";
    private static final String KEY_VER = "downloaded_version";
    private static final String KEY_CODE = "downloaded_version_code";
    private static final String KEY_SIZE = "downloaded_size";
    private static final String APK_DIR = "updates";
    private static final String APK_FILE = "DailyLessonPlanner-update.apk";
    private static final String APK_PART_FILE = "DailyLessonPlanner-update.apk.part";

    private final AtomicBoolean isDownloading = new AtomicBoolean(false);
    private final AtomicBoolean cancelRequested = new AtomicBoolean(false);
    private String pendingAuthUrl = "";

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        captureAuthIntent(intent);
    }

    @Override
    public void load() {
        super.load();
        if (getActivity() != null) {
            captureAuthIntent(getActivity().getIntent());
        }
    }

    private void captureAuthIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if ("dailylessonplanner".equals(data.getScheme()) && "auth".equals(data.getHost())) {
            String fullUrl = data.toString();
            pendingAuthUrl = fullUrl;
            JSObject event = new JSObject();
            event.put("url", fullUrl);
            notifyListeners("nativeAuthCallback", event, true);
        }
    }

    @PluginMethod
    public void getLaunchAuthUrl(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("url", pendingAuthUrl != null ? pendingAuthUrl : "");
        pendingAuthUrl = "";
        call.resolve(ret);
    }

    @PluginMethod
    public void openExternalUrl(PluginCall call) {
        String rawUrl = call.getString("url", "");
        if (rawUrl == null || (!rawUrl.startsWith("https://") && !rawUrl.startsWith("http://"))) {
            call.reject("Invalid URL");
            return;
        }
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(rawUrl));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to open browser: " + e.getMessage());
        }
    }

    @PluginMethod
    public void nativeGoogleSignIn(PluginCall call) {
        String serverClientId = call.getString("serverClientId", "");
        if (serverClientId == null || serverClientId.trim().isEmpty()) {
            call.reject("Missing serverClientId for Google Sign-In", "MISSING_CLIENT_ID");
            return;
        }
        final Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable", "NO_ACTIVITY");
            return;
        }
        final String trimmedClientId = serverClientId.trim();
        activity.runOnUiThread(() -> {
            try {
                GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestIdToken(trimmedClientId)
                    .requestEmail()
                    .requestProfile()
                    .build();
                final GoogleSignInClient client = GoogleSignIn.getClient(activity, gso);
                // Sign out cached Play Services session so user can pick Teacher or Admin account freely
                client.signOut().addOnCompleteListener(activity, task -> {
                    try {
                        Intent signInIntent = client.getSignInIntent();
                        startActivityForResult(call, signInIntent, "handleGoogleSignInResult");
                    } catch (Exception e) {
                        call.reject("Failed to launch Google Sign-In: " + e.getMessage(), "LAUNCH_FAILED");
                    }
                });
            } catch (Exception e) {
                call.reject("Google Sign-In init error: " + e.getMessage(), "INIT_FAILED");
            }
        });
    }

    @ActivityCallback
    private void handleGoogleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result == null || result.getData() == null) {
            call.reject("Google Sign-In cancelled", "12501");
            return;
        }
        try {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(result.getData());
            GoogleSignInAccount account = task.getResult(ApiException.class);
            if (account == null) {
                call.reject("No Google account returned", "NO_ACCOUNT");
                return;
            }
            String idToken = account.getIdToken();
            if (idToken == null || idToken.trim().isEmpty()) {
                call.reject("Google ID token missing. Check Web OAuth Client ID and SHA-1 in Firebase.", "10");
                return;
            }
            JSObject ret = new JSObject();
            ret.put("idToken", idToken);
            ret.put("email", account.getEmail() != null ? account.getEmail() : "");
            ret.put("displayName", account.getDisplayName() != null ? account.getDisplayName() : "");
            ret.put("photoUrl", account.getPhotoUrl() != null ? account.getPhotoUrl().toString() : "");
            call.resolve(ret);
        } catch (ApiException e) {
            call.reject("Google Sign-In failed (" + e.getStatusCode() + "): " + e.getMessage(), String.valueOf(e.getStatusCode()));
        } catch (Exception e) {
            call.reject("Google Sign-In error: " + e.getMessage(), "UNKNOWN");
        }
    }

    @PluginMethod
    public void nativeGoogleSignOut(PluginCall call) {
        final Activity activity = getActivity();
        if (activity == null) {
            JSObject ret = new JSObject();
            ret.put("signedOut", true);
            call.resolve(ret);
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).build();
                GoogleSignInClient client = GoogleSignIn.getClient(activity, gso);
                client.signOut().addOnCompleteListener(activity, task -> {
                    JSObject ret = new JSObject();
                    ret.put("signedOut", true);
                    call.resolve(ret);
                });
            } catch (Exception e) {
                JSObject ret = new JSObject();
                ret.put("signedOut", false);
                call.resolve(ret);
            }
        });
    }

    private File getUpdatesDir() {
        File dir = new File(getContext().getFilesDir(), APK_DIR);
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return dir;
    }

    private File getApkFile() {
        return new File(getUpdatesDir(), APK_FILE);
    }

    private File getPartFile() {
        return new File(getUpdatesDir(), APK_PART_FILE);
    }

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo info = pm.getPackageInfo(getContext().getPackageName(), 0);
            long versionCode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? info.getLongVersionCode()
                : info.versionCode;
            boolean canInstall = Build.VERSION.SDK_INT < Build.VERSION_CODES.O
                || pm.canRequestPackageInstalls();

            JSObject ret = new JSObject();
            ret.put("versionName", info.versionName != null ? info.versionName : "1.0.0");
            ret.put("versionCode", versionCode);
            ret.put("canRequestPackageInstalls", canInstall);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to read app info: " + e.getMessage());
        }
    }

    @PluginMethod
    public void getDownloadedUpdate(PluginCall call) {
        try {
            File apk = getApkFile();
            SharedPreferences prefs = getPrefs();
            String ver = prefs.getString(KEY_VER, "");
            int code = prefs.getInt(KEY_CODE, 0);
            long expectedSize = prefs.getLong(KEY_SIZE, 0L);

            boolean valid = apk.exists()
                && apk.length() > 100000L
                && ver != null && !ver.isEmpty()
                && (expectedSize <= 0L || apk.length() == expectedSize);

            JSObject ret = new JSObject();
            ret.put("exists", valid);
            ret.put("version", valid ? ver : "");
            ret.put("versionCode", valid ? code : 0);
            ret.put("sizeBytes", valid ? apk.length() : 0L);
            ret.put("downloading", isDownloading.get());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to check downloaded update: " + e.getMessage());
        }
    }

    @PluginMethod
    public void clearDownloadedApk(PluginCall call) {
        try {
            File apk = getApkFile();
            File part = getPartFile();
            if (apk.exists()) apk.delete();
            if (part.exists()) part.delete();
            getPrefs().edit().clear().apply();
            JSObject ret = new JSObject();
            ret.put("cleared", true);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to clear downloaded APK: " + e.getMessage());
        }
    }

    @PluginMethod
    public void fetchText(PluginCall call) {
        final String rawUrl = call.getString("url", "");
        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            call.reject("Missing URL");
            return;
        }
        new Thread(() -> {
            HttpURLConnection conn = null;
            InputStream in = null;
            try {
                String currentUrl = rawUrl.trim();
                int redirects = 0;
                while (redirects < 8) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(15000);
                    conn.setUseCaches(false);
                    conn.setRequestProperty("Cache-Control", "no-cache");
                    conn.setRequestProperty("User-Agent", "DailyLessonPlanner-Android-Updater");
                    conn.connect();

                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (location == null || location.isEmpty()) {
                            throw new Exception("Redirect without Location header");
                        }
                        URL base = new URL(currentUrl);
                        currentUrl = new URL(base, location).toString();
                        redirects++;
                        continue;
                    }
                    if (code < 200 || code >= 300) {
                        throw new Exception("HTTP " + code);
                    }
                    break;
                }

                in = new BufferedInputStream(conn.getInputStream());
                java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) != -1) {
                    baos.write(buf, 0, n);
                }
                JSObject ret = new JSObject();
                ret.put("text", baos.toString("UTF-8"));
                call.resolve(ret);
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Fetch failed");
            } finally {
                try { if (in != null) in.close(); } catch (Exception ignored) {}
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        cancelRequested.set(true);
        JSObject ret = new JSObject();
        ret.put("cancelled", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadApk(PluginCall call) {
        final String rawUrl = call.getString("url", "");
        final String version = call.getString("version", "");
        final Integer versionCodeObj = call.getInt("versionCode", 0);
        final int versionCode = versionCodeObj != null ? versionCodeObj : 0;

        if (rawUrl == null || rawUrl.trim().isEmpty()) {
            call.reject("Missing APK download URL");
            return;
        }
        if (!isDownloading.compareAndSet(false, true)) {
            call.reject("Download already in progress");
            return;
        }
        cancelRequested.set(false);

        new Thread(() -> {
            HttpURLConnection conn = null;
            InputStream in = null;
            FileOutputStream out = null;
            File partFile = getPartFile();
            File finalFile = getApkFile();

            try {
                String currentUrl = rawUrl.trim();
                int redirects = 0;
                while (redirects < 8) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "DailyLessonPlanner-Android-Updater");
                    conn.connect();

                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (location == null || location.isEmpty()) {
                            throw new Exception("Redirect without Location header");
                        }
                        URL base = new URL(currentUrl);
                        currentUrl = new URL(base, location).toString();
                        redirects++;
                        continue;
                    }
                    if (code < 200 || code >= 300) {
                        throw new Exception("HTTP " + code + " while downloading APK");
                    }
                    break;
                }

                long totalBytes = Build.VERSION.SDK_INT >= Build.VERSION_CODES.N
                    ? conn.getContentLengthLong()
                    : conn.getContentLength();

                if (partFile.exists()) partFile.delete();
                in = new BufferedInputStream(conn.getInputStream(), 16384);
                out = new FileOutputStream(partFile);

                byte[] buffer = new byte[16384];
                long received = 0L;
                int count;
                int lastPercent = -1;
                long lastNotify = 0L;

                while ((count = in.read(buffer)) != -1) {
                    if (cancelRequested.get()) {
                        throw new Exception("DOWNLOAD_CANCELLED");
                    }
                    out.write(buffer, 0, count);
                    received += count;

                    long now = System.currentTimeMillis();
                    int percent = totalBytes > 0
                        ? (int) Math.min(100, (received * 100L) / totalBytes)
                        : -1;

                    if (percent != lastPercent || now - lastNotify >= 150) {
                        lastPercent = percent;
                        lastNotify = now;
                        JSObject progress = new JSObject();
                        progress.put("percent", percent);
                        progress.put("receivedBytes", received);
                        progress.put("totalBytes", totalBytes);
                        notifyListeners("downloadProgress", progress);
                    }
                }

                out.flush();
                out.close();
                out = null;
                in.close();
                in = null;

                if (received < 100000L) {
                    throw new Exception("Downloaded APK file is too small or invalid");
                }
                if (totalBytes > 0 && received != totalBytes) {
                    throw new Exception("Incomplete APK download");
                }

                if (finalFile.exists()) finalFile.delete();
                if (!partFile.renameTo(finalFile)) {
                    throw new Exception("Failed to finalize downloaded APK");
                }

                getPrefs().edit()
                    .putString(KEY_VER, version)
                    .putInt(KEY_CODE, versionCode)
                    .putLong(KEY_SIZE, finalFile.length())
                    .apply();

                JSObject doneProgress = new JSObject();
                doneProgress.put("percent", 100);
                doneProgress.put("receivedBytes", finalFile.length());
                doneProgress.put("totalBytes", finalFile.length());
                notifyListeners("downloadProgress", doneProgress);

                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("version", version);
                ret.put("versionCode", versionCode);
                ret.put("sizeBytes", finalFile.length());
                call.resolve(ret);
            } catch (Exception e) {
                if (partFile.exists()) partFile.delete();
                call.reject(e.getMessage() != null ? e.getMessage() : "Download failed");
            } finally {
                try { if (out != null) out.close(); } catch (Exception ignored) {}
                try { if (in != null) in.close(); } catch (Exception ignored) {}
                if (conn != null) conn.disconnect();
                isDownloading.set(false);
            }
        }).start();
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        try {
            File apk = getApkFile();
            if (!apk.exists() || apk.length() < 100000L) {
                JSObject missing = new JSObject();
                missing.put("status", "missing");
                call.resolve(missing);
                return;
            }

            Context ctx = getContext();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !ctx.getPackageManager().canRequestPackageInstalls()) {
                Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                permIntent.setData(Uri.parse("package:" + ctx.getPackageName()));
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(permIntent);

                JSObject ret = new JSObject();
                ret.put("status", "permission_required");
                call.resolve(ret);
                return;
            }

            Uri apkUri = FileProvider.getUriForFile(
                ctx,
                ctx.getPackageName() + ".fileprovider",
                apk
            );

            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(installIntent);

            JSObject ret = new JSObject();
            ret.put("status", "installer_launched");
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("Failed to launch installer: " + e.getMessage());
        }
    }
}
