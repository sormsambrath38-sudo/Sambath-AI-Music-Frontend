package com.sambath.aimusic;

import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.ClipData;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.provider.MediaStore;
import android.content.ContentValues;
import android.util.Base64;
import java.io.OutputStream;
import java.io.InputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.io.File;
import java.io.FileOutputStream;
import android.media.MediaScannerConnection;
import android.os.Environment;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.URLUtil;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.graphics.Color;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import androidx.activity.ComponentActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.core.content.FileProvider;
import androidx.activity.OnBackPressedCallback;
import android.widget.Toast;

public final class MainActivity extends ComponentActivity {
    // Test-only preview snapshot pinned to this isolated integration branch.
    // Production GitHub Pages and the Play Store app are not changed by this test build.
    private static final String APP_URL =
            "https://cdn.jsdelivr.net/gh/sormsambrath38-sudo/Sambath-AI-Music-Frontend@848585cacb36e379e35c8c32c6f8ebe5ce192d64/index.html";
    private static final String APP_HOST = "cdn.jsdelivr.net";
    private static final int FILE_CHOOSER_REQUEST = 4107;

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureSystemBars();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        webView.setBackgroundColor(Color.rgb(9, 9, 8));
        setContentView(webView);
        configureWebView();
        webView.addJavascriptInterface(new AndroidDownloadBridge(), "SambathNativeDownload");
        webView.addJavascriptInterface(new AndroidThemeBridge(), "SambathNativeTheme");
        if (savedInstanceState == null) {
            webView.loadUrl(APP_URL);
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    private void configureSystemBars() {
        Window window = getWindow();
        // Keep WebView content below Android system bars on Android 15/16 edge-to-edge devices.
        WindowCompat.setDecorFitsSystemWindows(window, true);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        applySystemBarTheme(false);
    }

    private void applySystemBarTheme(boolean lightTheme) {
        Window window = getWindow();
        window.setStatusBarColor(lightTheme
                ? Color.rgb(247, 247, 249)
                : Color.rgb(16, 13, 25));
        // Keep the Android navigation area dark with light gesture/button icons.
        window.setNavigationBarColor(Color.rgb(23, 21, 34));
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(lightTheme);
            controller.setAppearanceLightNavigationBars(false);
        }
    }

    /** Theme bridge called by theme.js after every Day/Night/Auto theme change. */
    private final class AndroidThemeBridge {
        @JavascriptInterface
        public void setTheme(String theme) {
            final boolean lightTheme = "light".equalsIgnoreCase(theme);
            runOnUiThread(() -> applySystemBarTheme(lightTheme));
        }
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Some CDN responses label an .html document as text/plain. Android WebView
                // then displays the source code instead of rendering the SAMBATH app UI.
                // Fetch only the pinned top-level document and explicitly declare it as HTML.
                // This is intentionally limited to the app document; API and media requests remain untouched.
                if (request.isForMainFrame() && APP_URL.equals(request.getUrl().toString())) {
                    HttpURLConnection connection = null;
                    try {
                        connection = (HttpURLConnection) new URL(APP_URL).openConnection();
                        connection.setInstanceFollowRedirects(true);
                        connection.setConnectTimeout(15000);
                        connection.setReadTimeout(30000);
                        connection.setUseCaches(false);
                        connection.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36");
                        connection.setRequestProperty("Accept", "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8");
                        int status = connection.getResponseCode();
                        if (status < 200 || status >= 300) {
                            throw new IllegalStateException("Frontend server returned HTTP " + status);
                        }
                        try (InputStream input = connection.getInputStream();
                             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                            byte[] buffer = new byte[8192];
                            int count;
                            int total = 0;
                            while ((count = input.read(buffer)) != -1) {
                                total += count;
                                if (total > 5 * 1024 * 1024) {
                                    throw new IllegalStateException("Frontend HTML is larger than expected");
                                }
                                output.write(buffer, 0, count);
                            }
                            return new WebResourceResponse("text/html", "UTF-8",
                                    new ByteArrayInputStream(output.toByteArray()));
                        }
                    } catch (Exception error) {
                        String message = "<!doctype html><html lang='km'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>SAMBATH AI MUSIC</title><body style='margin:0;padding:28px;background:#100d19;color:#fff;font:16px sans-serif;text-align:center'><h2>មិនអាចភ្ជាប់ SAMBATH AI MUSIC បានទេ</h2><p>សូមពិនិត្យ Internet រួចចុចសាកល្បងម្ដងទៀត។</p><button onclick='location.reload()' style='padding:12px 20px;border:0;border-radius:10px;background:#8b5cf6;color:white'>សាកល្បងម្ដងទៀត</button></body></html>";
                        byte[] bytes = message.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                        return new WebResourceResponse("text/html", "UTF-8",
                                new ByteArrayInputStream(bytes));
                    } finally {
                        if (connection != null) connection.disconnect();
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return routeUrl(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return routeUrl(Uri.parse(url));
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        WebResourceError error) {
                if (request.isForMainFrame()) {
                    Toast.makeText(MainActivity.this,
                            "មិនអាចភ្ជាប់ SAMBATH AI MUSIC បានទេ។ សូមពិនិត្យ Internet ហើយសាកល្បងម្ដងទៀត។",
                            Toast.LENGTH_LONG).show();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                        "image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"
                });
                try {
                    startActivityForResult(Intent.createChooser(intent, "ជ្រើសរើសរូបភាព"),
                            FILE_CHOOSER_REQUEST);
                    return true;
                } catch (ActivityNotFoundException error) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "រកមិនឃើញកម្មវិធីជ្រើសរើសរូបភាពទេ។",
                            Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) ->
                enqueueDownload(url, userAgent, contentDisposition, mimeType));
    }


    /**
     * Saves authenticated audio bytes already fetched by the web app.
     * The WebView is restricted to the first-party HTTPS app host; external URLs
     * are opened outside the WebView. Files are written only to Downloads/SAMBATH AI MUSIC.
     */
    private final class AndroidDownloadBridge {
        @JavascriptInterface
        public boolean saveBase64(String requestedName, String mimeType, String encoded) {
            if (encoded == null || encoded.length() > 140_000_000) return false;
            String safeName = requestedName == null ? "SAMBATH-AI-MUSIC-audio" : requestedName;
            safeName = safeName.replaceAll("[\\\\/:*?\\\"<>|]", "_").trim();
            if (safeName.isEmpty()) safeName = "SAMBATH-AI-MUSIC-audio";
            String safeMime = (mimeType == null || mimeType.isEmpty()) ? "application/octet-stream" : mimeType;
            OutputStream output = null;
            android.net.Uri itemUri = null;
            try {
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length == 0 || bytes.length > 100 * 1024 * 1024) return false;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, safeMime);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/SAMBATH AI MUSIC");
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    itemUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (itemUri == null) return false;
                    output = getContentResolver().openOutputStream(itemUri);
                    if (output == null) throw new IllegalStateException("Cannot open Downloads output.");
                    output.write(bytes);
                    output.flush();
                    output.close();
                    output = null;
                    ContentValues ready = new ContentValues();
                    ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContentResolver().update(itemUri, ready, null, null);
                } else {
                    File directory = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (directory == null) return false;
                    File target = new File(directory, safeName);
                    output = new FileOutputStream(target);
                    output.write(bytes);
                    output.flush();
                    output.close();
                    output = null;
                    MediaScannerConnection.scanFile(MainActivity.this,
                            new String[]{target.getAbsolutePath()}, new String[]{safeMime}, null);
                }
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "បានរក្សាទុកក្នុង Downloads/SAMBATH AI MUSIC", Toast.LENGTH_LONG).show());
                return true;
            } catch (Exception error) {
                if (itemUri != null) getContentResolver().delete(itemUri, null, null);
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "មិនអាចរក្សាទុកឯកសារបានទេ។", Toast.LENGTH_LONG).show());
                return false;
            } finally {
                if (output != null) {
                    try { output.close(); } catch (Exception ignored) { }
                }
            }
        }

        @JavascriptInterface
        public boolean shareText(String title, String message, String url) {
            String safeTitle = title == null ? "SAMBATH AI MUSIC" : title.trim();
            String safeMessage = message == null ? "" : message.trim();
            String safeUrl = url == null ? "" : url.trim();
            if (safeMessage.length() > 4000 || safeUrl.length() > 2048) return false;
            if (safeMessage.isEmpty() && safeUrl.isEmpty()) return false;
            String sharedText = safeMessage;
            if (!safeUrl.isEmpty()) sharedText = sharedText.isEmpty() ? safeUrl : sharedText + "\n" + safeUrl;
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType("text/plain");
            shareIntent.putExtra(Intent.EXTRA_TITLE, safeTitle);
            shareIntent.putExtra(Intent.EXTRA_TEXT, sharedText);
            runOnUiThread(() -> {
                try {
                    startActivity(Intent.createChooser(shareIntent, "Share SAMBATH Community Post"));
                } catch (ActivityNotFoundException error) {
                    Toast.makeText(MainActivity.this, "រកមិនឃើញកម្មវិធីសម្រាប់ចែករំលែកទេ។", Toast.LENGTH_LONG).show();
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean shareBase64(String requestedName, String mimeType, String encoded) {
            if (encoded == null || encoded.length() > 140_000_000) return false;
            String safeName = requestedName == null ? "SAMBATH-AI-MUSIC-song.mp3" : requestedName;
            safeName = safeName.replaceAll("[\\\\/:*?\\\"<>|]", "_").trim();
            if (safeName.isEmpty()) safeName = "SAMBATH-AI-MUSIC-song.mp3";
            String safeMime = (mimeType == null || mimeType.isEmpty()) ? "audio/mpeg" : mimeType;
            try {
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length == 0 || bytes.length > 100 * 1024 * 1024) return false;
                File directory = new File(getCacheDir(), "shared_songs");
                if (!directory.exists() && !directory.mkdirs()) return false;
                File target = new File(directory, safeName);
                try (FileOutputStream output = new FileOutputStream(target)) {
                    output.write(bytes);
                    output.flush();
                }
                Uri contentUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        target);
                Intent shareIntent = new Intent(Intent.ACTION_SEND);
                shareIntent.setType(safeMime);
                shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                shareIntent.putExtra(Intent.EXTRA_TITLE, safeName);
                shareIntent.setClipData(ClipData.newUri(getContentResolver(), safeName, contentUri));
                shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> {
                    try {
                        startActivity(Intent.createChooser(shareIntent, "Share song"));
                    } catch (ActivityNotFoundException error) {
                        Toast.makeText(MainActivity.this, "រកមិនឃើញកម្មវិធីសម្រាប់ចែករំលែកទេ។", Toast.LENGTH_LONG).show();
                    }
                });
                return true;
            } catch (Exception error) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "មិនអាចរៀបចំបទចម្រៀងសម្រាប់ចែករំលែកបានទេ។", Toast.LENGTH_LONG).show());
                return false;
            }
        }
    }

    private boolean routeUrl(Uri uri) {
        String scheme = uri.getScheme() == null ? "" : uri.getScheme();
        String host = uri.getHost() == null ? "" : uri.getHost();
        if ("https".equalsIgnoreCase(scheme) && APP_HOST.equalsIgnoreCase(host)) {
            return false;
        }
        if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)
                || "mailto".equalsIgnoreCase(scheme) || "tel".equalsIgnoreCase(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException error) {
                Toast.makeText(this, "មិនមានកម្មវិធីសម្រាប់បើកតំណនេះទេ។",
                        Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        return true;
    }

    private void enqueueDownload(String url, String userAgent, String disposition, String mimeType) {
        try {
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setTitle("SAMBATH AI MUSIC");
            request.setDescription("កំពុងទាញយកឯកសារចម្រៀង...");
            request.setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            String guessedName = URLUtil.guessFileName(url, disposition, mimeType);
            if (guessedName == null || guessedName.trim().isEmpty()) guessedName = "SAMBATH-AI-MUSIC-audio";
            guessedName = guessedName.replaceAll("[\\\\/:*?\\\"<>|]", "_");
            String safeName = "SAMBATH-" + System.currentTimeMillis() + "-" + guessedName;
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeName);
            request.addRequestHeader("User-Agent", userAgent);
            String cookies = CookieManager.getInstance().getCookie(url);
            if (cookies != null) request.addRequestHeader("Cookie", cookies);
            if (mimeType != null && !mimeType.isEmpty()) request.setMimeType(mimeType);
            ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(request);
            Toast.makeText(this, "បានចាប់ផ្ដើមទាញយក។", Toast.LENGTH_SHORT).show();
        } catch (RuntimeException error) {
            Toast.makeText(this, "មិនអាចទាញយកឯកសារបានទេ។", Toast.LENGTH_LONG).show();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.setWebChromeClient(null);
            webView.setWebViewClient(null);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
