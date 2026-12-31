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


test("My Music and player requests refresh expired Supabase sessions",()=>{
 assert.match(html,/fetchWithSambathSession\([\s\S]*?\/api\/v1\/music\/jobs/);
 assert.match(html,/fetchWithSambathSession\(new URL\(path,BACKEND_URL/);
 assert.doesNotMatch(html,/const response=await fetch\(\x60\$\{BACKEND_URL\}\/api\/v1\/music\/jobs\/\$\{encodeURIComponent\(song\.task_id\)\}/);
});

test("Mini Player favorite status uses a scoped library request guard",()=>{
 const start=html.indexOf("async function loadMiniPlayerFavoriteStatus(job)");
 const end=html.indexOf("\nasync function toggleCurrentSongFavorite",start);
 const favorite=html.slice(start,end);
 assert.match(favorite,/const libraryRequestId = sambathLibraryLoadRequestId/);
 assert.match(favorite,/if \(libraryRequestId !== sambathLibraryLoadRequestId\) return/);
 assert.doesNotMatch(favorite,/\bloadRequestId\b/);
});


test("generation polling and protected audio downloads refresh expired sessions",()=>{
 assert.match(html,/async function monitorGeneratedSong[\s\S]*?fetchWithSambathSession\(/);
 assert.match(html,/const audioResponse = await fetchWithSambathSession\(/);
 assert.match(html,/async function fetchWithSambathSession\([\s\S]*?refreshSession\(\)/);
});

test("AI Chat user messages display the signed-in user's saved profile photo",()=>{
 assert.match(html,/let sambathAssistantUserAvatarUrl=""/);
 assert.match(html,/function updateAssistantChatUserAvatars\(\)[\s\S]*?\.assistant-chat-message\.user \.assistant-chat-avatar/);
 assert.match(html,/sambathAssistantUserAvatarUrl=avatar;[\s\S]*?updateAssistantChatUserAvatars\(\)/);
 assert.match(html,/if\(user\)\{avatar\.dataset\.avatarFallback="●";if\(sambathAssistantUserAvatarUrl\)/);
 assert.match(html,/sambathAssistantUserAvatarUrl=av;updateAssistantChatUserAvatars\(\)/);
 assert.match(html,/\.assistant-chat-avatar img\{display:block;width:100%;height:100%;object-fit:cover/);
});

test("AI Chat offers a safe retry after a failed request and can reconnect chat history",()=>{
 assert.match(html,/function appendAssistantChatError\(message, retryMessage, failedUserBubble\)/);
 assert.match(html,/retry\.addEventListener\("click",\(\)=>\{[\s\S]*?failedUserBubble\?\.remove\(\)[\s\S]*?input\.value=String\(retryMessage\|\|""\)/);
 assert.match(html,/catch\(error\)\{appendAssistantChatError\(assistantFriendlyError\(error\),message,failedUserBubble\);\}/);
 assert.match(html,/assistantHistoryUnavailable=false;[\s\S]*?ប្រព័ន្ធនឹងសាកល្បងភ្ជាប់ម្ដងទៀតដោយស្វ័យប្រវត្តិ/);
 assert.match(html,/\.assistant-chat-retry\{[\s\S]*?min-height:40px/);
});
