"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");

test("Full Player labels refresh for Khmer and English language changes",()=>{
 const start=html.indexOf("// Refresh persistent Full Player chrome whenever the app language changes.");
 const end=html.indexOf("\n}",start);
 assert.ok(start>=0,"Full Player language refresh must be part of the global language controller");
 const block=html.slice(start,end);
 for(const id of ["fullPlayerSyncStart","fullPlayerSyncMark","fullPlayerSyncFinish","fullPlayerSyncCancel","fullPlayerQueue","fullPlayerSpeed"]) {
  assert.ok(block.includes('"'+id+'"'),"Missing translated Full Player target "+id);
 }
 assert.match(block,/language === "km"/);
 assert.match(block,/playerHeader\.textContent=playerText\.now/);
 assert.match(block,/playerLyricsHeading\.textContent=playerText\.lyrics/);
 assert.match(block,/window\.refreshFullPlayerLanguage\?\.\(language\)/,"Dynamic sync hint must be recomputed from current lyric timing state.");
 assert.match(html,/window\.refreshFullPlayerLanguage=function\(language=getAppLanguage\(\)\)/);
});

test("Full Player refresh preserves active song data and updates it after language changes",()=>{
 const start=html.indexOf("// Refresh persistent Full Player chrome whenever the app language changes.");
 const end=html.indexOf("\n}",start);
 const block=html.slice(start,end);
 assert.doesNotMatch(block,/updateFullPlayerInfo\(\)/,"Language switching must not re-render lyrics or clear saved timing state.");
 assert.match(block,/refreshFullPlayerLanguage/,"Language switching must refresh the sync status from existing state.");
 assert.match(html,/function updateFullPlayerInfo\(\)/);
});
