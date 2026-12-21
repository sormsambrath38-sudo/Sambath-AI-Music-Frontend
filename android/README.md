# SAMBATH AI MUSIC — Android WebView App

This Android app opens the current SAMBATH AI MUSIC web application inside a native Android WebView. It does not show the Chrome Custom Tabs toolbar.

- Application ID: `com.sambath.aimusic`
- Version: `1.2.0` (versionCode 3)
- Minimum Android: API 24
- Compile / target SDK: API 36
- Launcher artwork: the approved original SAMBATH black-and-gold artwork.

## Build and install a test APK

1. Open GitHub Actions.
2. Run **SAMBATH AI MUSIC Android WebView App**, or wait for the pull-request check.
3. Download the `sambath-ai-music-debug-apk` artifact.
4. Install it on an Android test phone. The debug build uses application ID `com.sambath.aimusic.debug`, so it can be installed alongside a production app.

The app loads the production website configured in `MainActivity.java`. A successful APK build does not mean the website/backend has been deployed or that every live feature has been tested.

## Release signing

The workflow creates a signed release APK and AAB only when all four existing GitHub Actions secrets are configured:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Never commit a keystore or its passwords. Do not create or rotate a signing key without the owner's explicit approval. A debug APK cannot update a production-signed installation or be uploaded to Google Play as a release.

## WebView security and behavior

- JavaScript and DOM storage are enabled because the web app requires them.
- File access from local filesystem paths and mixed-content HTTP resources are disabled.
- Only the configured SAMBATH GitHub Pages host stays inside the app; external links open outside the app.
- The image picker is limited to image MIME types.
- MP3 downloads are handed to Android DownloadManager.
- Internet access is required.

Before release, verify the configured HTTPS website, login, audio playback, file upload, downloads, back navigation, screen rotation, and behavior on the owner's Android device. No production deployment or paid service is triggered by this workflow.
