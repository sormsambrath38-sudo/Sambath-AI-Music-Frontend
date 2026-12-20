# SAMBATH AI MUSIC — Android TWA

Package ID: `com.sambath.aimusic`  
Version: `1.0.0 (versionCode 1)`  
Target SDK: 36  
Minimum SDK: 23

## Important: verify the production website first

The current launcher configuration points to:

`https://sormsambrath38-sudo.github.io/Sambath-AI-Music-Frontend/`

This URL was selected from the existing project context, but it must be confirmed reachable and must be the final HTTPS origin before release. If the production URL changes, update the DEFAULT_URL metadata and the BROWSABLE intent filter.

The TWA will show browser UI until Digital Asset Links verification succeeds.

**GitHub Pages project-site limitation:** this project currently uses a project-site URL under `/Sambath-AI-Music-Frontend/`. Digital Asset Links must be served from the origin root at `https://sormsambrath38-sudo.github.io/.well-known/assetlinks.json`, not from the repository subpath. This repository alone does not prove that the origin-root file can be hosted. Before release, use a verified custom domain mapped to this app or configure the account's root GitHub Pages site to serve the file. Do not claim verified full-screen TWA until a public HTTPS fetch of the exact origin-root file succeeds.

## Build a debug APK

Run the GitHub Actions workflow named **SAMBATH AI MUSIC Android TWA** using Actions > Run workflow. The debug APK is uploaded as the `sambath-ai-music-debug-apk` artifact.

The debug APK is for device smoke tests only. It is not a Google Play upload package and it does not prove Digital Asset Links verification.

## Release signing

Never commit a keystore or passwords to this repository.

Create a dedicated upload keystore and configure these GitHub Actions repository secrets:

- `ANDROID_KEYSTORE_BASE64`: base64-encoded upload keystore file
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The workflow will then produce a signed Android App Bundle (.aab). Keep an encrypted offline backup of the keystore and passwords. Do not rotate or lose the upload key without following Google's Play App Signing recovery process.

## Digital Asset Links — required before full-screen TWA

After the final signing certificate is known, publish this file on the exact production website at:

`/.well-known/assetlinks.json`

Use the final package name `com.sambath.aimusic` and the SHA-256 fingerprint of the certificate that signs the installed app. For Google Play distribution, verify which certificate fingerprint is required for the installed Play-signed app and include the appropriate fingerprint(s).

Do not publish placeholder fingerprints. Until the file is valid and publicly reachable over HTTPS, the TWA may open with browser UI.

## Google Play release gates

- Confirm the website URL and public PWA manifest.
- Verify the PWA passes TWA quality checks and Digital Asset Links.
- Create the Play Console app using package ID `com.sambath.aimusic`.
- Configure Play App Signing and upload the signed AAB.
- Complete store listing, privacy policy, Data safety, content rating, app access instructions, and testing tracks.
- Complete the applicable testing and production-access requirements for the developer account.

This project does not publish to Google Play automatically. A human owner must review the Play Console declarations and submit the release.
