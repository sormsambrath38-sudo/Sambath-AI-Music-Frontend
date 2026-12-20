# SAMBATH AI MUSIC — Web + Android

## Web app

The existing `index.html` remains the website entry point. The PWA manifest and service worker provide install metadata and a basic offline app-shell fallback. Authenticated API requests are intentionally not cached.

## Android app

- Application ID: `com.sambath.aimusic`
- Display name: `SAMBATH AI MUSIC`
- Android packaging: Capacitor 8
- Web assets are copied into `www/` by the build script.

### Local Android build

Requirements: Node.js 22+, Java 21, Android Studio and Android SDK.

```bash
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Build a debug APK from a terminal:

```bash
cd android
./gradlew assembleDebug
```

### GitHub Actions

Run the **Build SAMBATH AI MUSIC Android** workflow from the Actions tab. It produces:
- a debug APK for installation/testing on a personal Android phone;
- an unsigned release AAB build artifact for signing and Play Console preparation.

Capacitor 8 targets Android API 36, matching the current Google Play new-app target requirement. The unsigned AAB is **not ready for Play Store upload**. Before public release, configure a private upload keystore, keep its passwords and alias only in protected GitHub Actions secrets or a secure local environment, sign the release bundle, and test the signed AAB. Never commit keystore files or passwords.

## Release checklist still required

- Confirm production backend URL and HTTPS behavior.
- Test Supabase login/session persistence and account recovery on Android.
- Test audio playback, background playback, downloads, sharing and Android lifecycle.
- Complete privacy policy, Data Safety answers, content rating and store listing.
- Configure signing and Play App Signing.
- Complete Google Play testing requirements for the developer account before production release.

No deployment or paid service is triggered by this repository workflow.
