# SAMBATH AI MUSIC — Android release preparation

## Approved Android identity

- Application name: **SAMBATH AI MUSIC**
- Package ID: `com.sambath.aimusic`
- Launcher label: `SAMBATH AI`
- Brand: official black-and-gold SAMBATH AI MUSIC icon supplied by the owner.

## Current delivery stage

This directory is a **release-preparation scaffold**, not a finished Android APK/AAB.
The web app remains hosted separately. The Android wrapper must be built as a Trusted Web Activity (TWA) after the HTTPS website is deployed and verified.

## Required steps before a Play Store build

1. Merge and deploy the reviewed PWA only after the owner approves the PR.
2. Verify the exact HTTPS start URL and web manifest on the deployed origin.
3. Generate a production signing key in a secure local environment. Never commit the keystore or passwords.
4. Build the TWA wrapper with Bubblewrap using the approved package ID and app icon.
5. Sign the Android App Bundle (AAB) with the production upload key.
6. Publish `/.well-known/assetlinks.json` using the SHA-256 fingerprint of the certificate that signs the installed app.
7. Verify Digital Asset Links and test the signed build on a physical Android phone.
8. Complete Play Console app content, privacy policy, data safety, testing track, and store listing.

## Local install for the current web app

When the PWA URL is deployed and available over HTTPS, open it in Chrome on Android and use **Install app** or **Add to Home screen**. This installs the web app; it is not an APK and is not a Play Store release.

## Security

- Do not commit `.jks`, `.keystore`, service account JSON, API secrets, Supabase service-role keys, or signing passwords.
- Keep release signing credentials in a protected GitHub Environment or build locally.
- Do not publish an Asset Links file containing a placeholder fingerprint.
- Do not claim Play Store readiness until a signed AAB, verified Asset Links, privacy/data-safety declarations, and physical-device tests are complete.


## Android device smoke-test build

- The CI debug APK uses package ID `com.sambath.aimusic.debug` so it can be installed alongside any production package without replacing it.
- The Android WebView file picker accepts JPG, PNG, WEBP, MP4 and WEBM so Community attachments can be selected on a device.
- The debug APK is a test build only. It is not signed for Play Store release and does not prove production readiness.
