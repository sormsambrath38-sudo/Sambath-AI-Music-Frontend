const fs = require("node:fs");
const path = require("node:path");
const script = fs.readFileSync(path.join(__dirname, "configure-android-signing.js"), "utf8");
const workflow = fs.readFileSync(path.join(__dirname, "../.github/workflows/release-android.yml"), "utf8");
const checks = [
  [script.includes("ANDROID_KEYSTORE_PASSWORD") && script.includes("ANDROID_KEY_ALIAS") && script.includes("ANDROID_KEY_PASSWORD"), "signing script requires all private key settings"],
  [script.includes("System.getenv(") && !script.includes("storePassword \"") , "signing secrets are read from environment, not hardcoded"],
  [workflow.includes("workflow_dispatch:") && !workflow.includes("push:"), "release signing workflow is manual only"],
  [workflow.includes("apksigner verify --verbose") && workflow.includes("jarsigner -verify -strict"), "release APK and AAB signature verification"],
  [workflow.includes("rm -f android/app/upload-keystore.jks"), "temporary signing keystore is deleted after build"],
  [workflow.includes("npm audit --omit=dev --audit-level=high"), "production dependency security audit"]
];
const failed = checks.filter(([ok]) => !ok);
for (const [ok, label] of checks) console.log((ok ? "PASS " : "FAIL ") + label);
if (failed.length) process.exit(1);
