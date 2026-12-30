const fs = require("node:fs");
const path = require("node:path");
const root = process.cwd();
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const manifest = readJson("manifest.webmanifest");
const twa = readJson("android/twa-config.json");
const gradle = fs.readFileSync(path.join(root, "android/app/build.gradle"), "utf8");
const gradleVersionName = gradle.match(/versionName\s+[\'"]([^\'"]+)[\'"]/)?.[1];
const gradleVersionCode = Number(gradle.match(/versionCode\s+(\d+)/)?.[1]);
const expectedPackage = "com.sambath.aimusic";
const errors = [];

if (twa.packageId !== expectedPackage) errors.push("TWA packageId must match the owner-approved package ID.");
if (!gradleVersionName || twa.versionName !== gradleVersionName) errors.push(`TWA versionName (${twa.versionName}) must match Gradle (${gradleVersionName || "missing"}).`);
if (!Number.isInteger(gradleVersionCode) || twa.versionCode !== gradleVersionCode) errors.push(`TWA versionCode (${twa.versionCode}) must match Gradle (${Number.isInteger(gradleVersionCode) ? gradleVersionCode : "missing"}).`);
if (manifest.name !== "SAMBATH AI MUSIC") errors.push("Web manifest name must remain SAMBATH AI MUSIC.");
if (manifest.display !== "standalone") errors.push("PWA display must be standalone.");
if (!manifest.icons?.some((icon) => icon.sizes === "512x512")) errors.push("A 512x512 app icon is required.");
for (const icon of manifest.icons || []) {
  if (!fs.existsSync(path.join(root, icon.src.replace(/^\.\//, "")))) errors.push("Missing manifest icon: " + icon.src);
}
if (!twa.webManifestUrl.startsWith("https://")) errors.push("TWA webManifestUrl must use HTTPS.");
if (!twa.startUrl.startsWith("https://")) errors.push("TWA startUrl must use HTTPS.");
if (twa.host !== new URL(twa.startUrl).hostname) errors.push("TWA host must match the start URL host.");
const assetTemplate = fs.readFileSync(path.join(root, "android/assetlinks.json.template"), "utf8");
const assetLinks = JSON.parse(assetTemplate);
const fingerprint = assetLinks[0]?.target?.sha256_cert_fingerprints?.[0] || "";
if (assetLinks[0]?.target?.package_name !== expectedPackage) errors.push("Asset Links package name must match the approved package ID.");
if (!/^[A-Fa-f0-9]{2}(?::[A-Fa-f0-9]{2}){31}$/.test(fingerprint)) {
  console.log("INFO: Asset Links fingerprint is intentionally a placeholder until the production signing key exists.");
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Android release configuration validated. Signing and Digital Asset Links remain pending.");
