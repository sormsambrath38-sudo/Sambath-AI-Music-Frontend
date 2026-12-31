"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const html=fs.readFileSync("index.html","utf8");

test("Android mobile layout prevents horizontal viewport overflow",()=>{
 assert.match(html,/<meta name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover">/);
 assert.match(html,/id="sambath-android-mobile-layout-v2"/);
 assert.match(html,/overflow-x:clip!important/);
 assert.match(html,/\.view input,\.view textarea,\.view select[\s\S]*?min-width:0!important/);
});

test("Create Studio action buttons wrap instead of extending beyond the screen",()=>{
 assert.match(html,/\.actions\{[\s\S]*?flex-wrap:wrap!important/);
 assert.match(html,/\.actions>\*\{[\s\S]*?overflow-wrap:anywhere!important/);
 assert.match(html,/@media\(max-width:380px\)[\s\S]*?\.actions>\*\{flex-basis:100%!important\}/);
});

test("five-tab navigation remains fixed and has five equal responsive columns",()=>{
 const css=html.slice(html.indexOf('id="sambath-android-mobile-layout-v2"'));
 assert.match(css,/#appBottomNavigation\{[\s\S]*?position:fixed!important/);
 assert.match(css,/#appBottomNavigation\{[\s\S]*?grid-template-columns:repeat\(5,minmax\(0,1fr\)\)!important/);
 assert.match(css,/#appBottomNavigation\{[\s\S]*?bottom:0!important/);
 assert.match(html,/<div class="navlinks" id="appBottomNavigation"/);
});

test("AI Chat conversation viewport stays internally scrollable after clean-chat styling",()=>{
 const css=html.slice(html.lastIndexOf('id="sambath-ai-chat-final-scroll-v1"'));
 assert.match(css,/#assistant #assistantChatMessages\{[\s\S]*?overflow-y:auto!important/);
 assert.match(css,/#assistant #assistantChatMessages\{[\s\S]*?max-height:min\(58vh,620px\)!important/);
 assert.match(css,/overscroll-behavior-y:contain!important/);
 assert.match(css,/scroll-padding-block:16px 120px!important/);
});


test("My Music, generation polling and protected audio downloads refresh expired sessions",()=>{
 const library=html.slice(html.indexOf("async function loadSongs(force = false)"),html.indexOf("function ",html.indexOf("async function loadSongs(force = false)")+40));
 const poll=html.slice(html.indexOf("async function monitorGeneratedSong"),html.indexOf("function estimateHeartMuLaDurationSeconds"));
 assert.match(library,/fetchWithSambathSession\(/);
 assert.match(poll,/fetchWithSambathSession\(/);
 assert.match(html,/const audioResponse = await fetchWithSambathSession\(/);
 assert.match(html,/async function fetchWithSambathSession\([\s\S]*?refreshSession\(\)/);
});
