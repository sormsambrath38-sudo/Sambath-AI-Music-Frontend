"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const start = html.indexOf("async function openCommunityCreatorProfile(");
const end = html.indexOf("\nfunction renderCommunityPost(", start);
const profile = html.slice(start, end);
const postStart = html.indexOf("function renderCommunityPost(");
const postEnd = html.indexOf("\nfunction ", postStart + 10);
const postRenderer = html.slice(postStart, postEnd > 0 ? postEnd : undefined);

test("Community Feed includes an accessible Creator Profile panel", () => {
  assert.match(html, /id="communityCreatorProfile"/);
  assert.match(html, /aria-live="polite"/);
});

test("Creator Profile requests the authenticated public profile endpoint", () => {
  assert.ok(start >= 0 && end > start, "Creator Profile handler must exist");
  assert.match(profile, /communityRequest\("\/api\/v1\/community\/creators\/"\+encodeURIComponent\(creatorId\)\)/);
  assert.match(profile, /data\.creator\|\|\{\}/);
  assert.match(profile, /data\.posts\|\|\[\]/);
});

test("Creator Profile renders public identity and public posts safely", () => {
  assert.match(profile, /creator\.display_name/);
  assert.match(profile, /creator\.bio/);
  assert.match(profile, /creator\.avatar_url/);
  assert.match(profile, /posts\.forEach\(post=>postsBox\.append\(renderCommunityPost\(post\)\)\)/);
  assert.match(profile, /This Creator has not shared any public posts yet/);
});

test("Creator Profile provides close controls for success and error states", () => {
  assert.match(profile, /panel\.hidden=true;panel\.replaceChildren\(\)/);
  assert.match(profile, /catch\(error\)/);
  assert.match(profile, /cf-creator-close/);
});

test("Community post avatar and name both open the Creator Profile", () => {
  assert.ok(postStart >= 0 && postRenderer.length > 0, "Community post renderer must exist");
  assert.match(postRenderer, /avatar\.addEventListener\("click",openCreator\)/);
  assert.match(postRenderer, /name\.addEventListener\("click",openCreator\)/);
  assert.match(postRenderer, /event\.key==="Enter"\|\|event\.key===" "/);
  assert.match(postRenderer, /openCommunityCreatorProfile\(post\.user_id\)/);
});

test("Creator Profile ignores stale responses and invalidates pending requests on close", () => {
  assert.match(source, /let communityCreatorProfileRequestId=0/);
  assert.match(source, /const requestId=\+\+communityCreatorProfileRequestId/);
  assert.match(source, /requestId!==communityCreatorProfileRequestId\|\|panel\.hidden/);
  assert.match(source, /function closeCommunityCreatorProfile\(\)/);
  assert.match(source, /communityCreatorProfileRequestId\+\+/);
  assert.match(source, /close\.addEventListener\("click",closeCommunityCreatorProfile\)/);
});
