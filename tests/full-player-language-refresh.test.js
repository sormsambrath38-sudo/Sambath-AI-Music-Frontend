"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");
test("Full Player labels refresh for Khmer and English without re-rendering lyrics",()=>{
 const start=html.indexOf("// Refresh persistent Full Player chrome whenever the app language changes.");
 const end=html.indexOf("\n}",start);
 assert.ok(start>=0);
 const block=html.slice(start,end);
 for(const id of ["fullPlayerSyncStart","fullPlayerSyncMark","fullPlayerSyncFinish","fullPlayerSyncCancel","fullPlayerQueue","fullPlayerSpeed"]) assert.ok(block.includes('"'+id+'"'));
 assert.match(block,/language === "km"/);
 assert.match(block,/window\.refreshFullPlayerLanguage\?\.\(language\)/);
 assert.doesNotMatch(block,/updateFullPlayerInfo\(\)/);
 assert.match(html,/window\.refreshFullPlayerLanguage=function\(language=getAppLanguage\(\)\)/);
});
