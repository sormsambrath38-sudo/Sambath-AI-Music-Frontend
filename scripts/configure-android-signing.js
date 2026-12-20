const fs = require("node:fs");
const path = require("node:path");

const gradlePath = path.resolve("android/app/build.gradle");
const required = [
  "ANDROID_KEYSTORE_PATH",
  "ANDROID_KEYSTORE_PASSWORD",
  "ANDROID_KEY_ALIAS",
  "ANDROID_KEY_PASSWORD"
];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error("Missing Android signing environment variables:", missing.join(", "));
  process.exit(1);
}
if (!fs.existsSync(gradlePath)) {
  console.error("Android Gradle app file not found:", gradlePath);
  process.exit(1);
}

let gradle = fs.readFileSync(gradlePath, "utf8");
if (gradle.includes("signingConfigs.release")) {
  console.log("Release signing is already configured.");
  process.exit(0);
}
const androidOpen = gradle.match(/android\s*\{/);
if (!androidOpen) throw new Error("Could not find Android Gradle configuration.");
const buildTypes = gradle.match(/buildTypes\s*\{/);
if (!buildTypes) throw new Error("Could not find Android buildTypes block.");
const releaseBlock = gradle.match(/release\s*\{/);
if (!releaseBlock) throw new Error("Could not find Android release build type.");

const signingConfig = `
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }

`;
gradle = gradle.replace(buildTypes[0], signingConfig + buildTypes[0]);
const buildTypesIndex = gradle.indexOf(buildTypes[0]);
const releaseMatchInBuildTypes = gradle.slice(buildTypesIndex).match(/release\s*\{/);
if (!releaseMatchInBuildTypes) throw new Error("Could not re-find release build type.");
const releaseIndex = buildTypesIndex + releaseMatchInBuildTypes.index;
const openBrace = gradle.indexOf("{", releaseIndex);
gradle = gradle.slice(0, openBrace + 1) +
  `
            signingConfig signingConfigs.release
            ` +
  gradle.slice(openBrace + 1);
fs.writeFileSync(gradlePath, gradle);
console.log("Configured Gradle release signing without writing secret values into source files.");
