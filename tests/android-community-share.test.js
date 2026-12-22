"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const java=fs.readFileSync("android/app/src/main/java/com/sambath/aimusic/MainActivity.java","utf8");
const gradle=fs.readFileSync("android/app/build.gradle","utf8");
const workflow=fs.readFileSync(".github/workflows/android-debug-apk.yml","utf8");
test("Android file chooser allows only the supported Community image/video MIME list",()=>{
 assert.match(java,/Intent\.EXTRA_MIME_TYPES/);
 for(const mime of ["image/jpeg","image/png","image/webp","video/mp4","video/webm"])assert.ok(java.includes('"'+mime+'"'));
});
test("Android Community sharing exposes bounded text-only share sheet",()=>{
 assert.match(java,/public boolean shareText\(String title, String message, String url\)/);
 assert.match(java,/safeMessage\.length\(\) > 4000/);
 assert.match(java,/safeUrl\.length\(\) > 2048/);
 assert.match(java,/Intent\.ACTION_SEND/);
});
test("Android debug package verification matches Gradle applicationIdSuffix",()=>{
 assert.ok(java.includes("https://sambath-ai-music-preview.onrender.com/"));
 assert.ok(java.includes('private static final String APP_HOST = "sambath-ai-music-preview.onrender.com"'));
 assert.match(gradle,/applicationIdSuffix '\.debug'/);
 assert.match(workflow,/package: name='com\.sambath\.aimusic\.debug'/);
});
