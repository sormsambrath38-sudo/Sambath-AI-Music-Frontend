"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
test("AI Assistant distinguishes an unconfigured model provider from a generic failure",()=>{
 assert.ok(html.includes('code==="AI_ASSISTANT_NOT_CONFIGURED"'));
 assert.ok(html.includes("AI Model Provider"));
 assert.ok(html.includes("API URL, API Key"));
 assert.ok(html.includes("No AI provider charges are being incurred."));
});
