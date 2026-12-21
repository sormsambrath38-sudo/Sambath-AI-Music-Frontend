const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(m => m[1]);
const idSet = new Set(ids);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
assert.deepEqual([...new Set(duplicates)], [], 'Duplicate HTML IDs make controls ambiguous.');

function requireId(id, description = id) {
  assert.ok(idSet.has(id), description + ' is missing from index.html');
}
function requireText(text, description = text) {
  assert.ok(html.includes(text), description + ' is not wired in the frontend.');
}

// My Songs: list, refresh, filters and audio endpoints.
for (const id of ['songsList', 'songsStatus', 'refreshLibraryBtn', 'librarySearch', 'libraryStatusFilter', 'librarySort']) requireId(id);
for (const route of [
  '/api/v1/music/jobs',
  '/api/v1/music/jobs/',
  '/api/v1/music/jobs/',
  '/api/v1/music/jobs/',
  '/api/v1/music/library/favorites',
  '/api/v1/music/library/'
]) requireText(route, 'My Songs API route ' + route);

// Player: one shared audio element, guarded full-player and playback controls.
for (const id of ['miniPlayer', 'fullPlayer', 'miniPlayerPlayPause', 'miniPlayerProgress', 'fullPlayerPlayPause', 'fullPlayerPrevious', 'fullPlayerNext', 'fullPlayerQueue', 'fullPlayerSpeed']) requireId(id);
requireText('function openFullPlayer()', 'Full Player open handler');
requireText('await miniAudio.play()', 'Audio playback handler');
requireText('miniAudio.currentTime', 'Audio seek/progress handling');

// Account and Wallet: authenticated profile/security and server-sourced balance.
for (const id of ['accountProfileEditor', 'saveAccountProfile', 'accountChangePassword', 'accountResetPassword', 'accountCreditBalance', 'accountCreditStatus', 'toggleAccountSettings']) requireId(id);
requireText('/api/v1/account/credits', 'Credit Wallet backend request');
requireText('supabaseClient.auth.getSession()', 'Supabase session check');

// Community: text publishing, feed, likes/comments/reports and explicit disabled media notice.
for (const id of ['communityFeed', 'cfPostText', 'cfVisibility', 'cfStatus']) requireId(id);
for (const route of ['/api/v1/community/posts', '/api/v1/community/reports', '/api/v1/community/blocks/']) {
  requireText(route, 'Community API route ' + route);
}
requireText('Photo/video upload is not enabled yet', 'Honest Photo/Video availability notice');

// A button with an unavailable action must be disabled or explicitly announce the limitation.
const buttons = [...html.matchAll(/<button\\b([^>]*)>([\\s\\S]*?)<\\/button>/gi)];
const disabledButtons = buttons.filter(m => /\\bdisabled(?:\\s|=|>)/i.test(m[1])).length;
assert.ok(disabledButtons > 0, 'Expected unavailable controls to be disabled instead of pretending to work.');

console.log('Feature contract tests passed: unique IDs, My Songs, Player, Account, Wallet and Community wiring.');
