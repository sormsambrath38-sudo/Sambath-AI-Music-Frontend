# Android Release Signing — SAMBATH AI MUSIC

The debug APK is for private testing only. The signed release workflow is manual and will not run on ordinary pushes.

## Important key safety

- Create one dedicated Android upload/release keystore and keep at least two encrypted offline backups.
- Never commit the keystore, passwords, alias, or base64 keystore data to Git.
- Never send the keystore or passwords in chat.
- Losing the keystore can prevent publishing future updates under the same signing identity. Follow Google Play App Signing guidance when enrolling the app.
- Do not reuse a password from another account.

## Create the keystore on a trusted computer

Install a supported JDK (the build uses Java 21), open PowerShell or Terminal in a private folder, and run:

```bash
keytool -genkeypair -v -keystore sambath-ai-music-upload.jks -alias sambath-ai-music -keyalg RSA -keysize 4096 -validity 10000
```

Choose a strong, unique keystore password and key password when prompted. Keep the alias exactly as entered (example above: `sambath-ai-music`). Do not paste passwords into source files.

## Add four GitHub Actions secrets

Open the private repository → Settings → Secrets and variables → Actions → New repository secret.

Create these four secrets:

1. `ANDROID_KEYSTORE_BASE64` — the keystore file encoded as one base64 string.
2. `ANDROID_KEYSTORE_PASSWORD` — keystore password.
3. `ANDROID_KEY_ALIAS` — alias used above.
4. `ANDROID_KEY_PASSWORD` — key password.

PowerShell can encode the file without printing its binary contents:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes(".\sambath-ai-music-upload.jks")) | Set-Clipboard
```

Paste the copied string directly into the `ANDROID_KEYSTORE_BASE64` secret field. Do not paste it into a chat, issue, commit, or normal workflow log. On macOS/Linux use `base64 -w 0 sambath-ai-music-upload.jks` (or the platform's equivalent) and copy the output directly into the secret field.

## Run signed release

After all four secrets are saved, open Actions → **Build Signed SAMBATH AI MUSIC Android Release** → Run workflow. The workflow:
- runs app validation and production dependency audit;
- builds Android icon/splash resources from the project's own music-note brand artwork;
- signs APK and AAB using GitHub Actions secrets;
- verifies both signatures;
- deletes the temporary keystore from the runner;
- uploads the signed files as a short-lived build artifact.

Download and keep the signed files securely. The artifact expires after 14 days. This workflow does not publish to Google Play automatically.

## Current limitations

A signed build is not yet a store approval. Before public release, test on real devices, complete privacy/data-safety declarations, provide a privacy policy, review permissions and third-party SDKs, and complete Google Play's current testing/account requirements.
