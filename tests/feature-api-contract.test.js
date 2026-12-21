const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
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
  '/api/v1/music/jobs/${encodeURIComponent',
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
requireText('error.status=response.status', 'Community HTTP status handling');
requireText('cf-retry', 'Community Feed retry control');
requireText('retry.addEventListener("click",()=>loadCommunityFeed())', 'Community Feed retry action');



// Bottom navigation: exactly five fixed tabs, including a five-column layout.
requireText('grid-template-columns:repeat(5,minmax(0,1fr))!important', 'Five-tab fixed bottom navigation');
requireText('#appBottomNavigation{position:fixed!important', 'Fixed bottom navigation positioning');

// Playback continuity: remember the selected song and playback position without storing audio blobs.
requireText('SAMBATH_PLAYBACK_STATE_KEY', 'Playback resume state key');
requireText('function saveSambathPlaybackState', 'Playback state persistence');
requireText('function getSambathPlaybackResumeTime', 'Playback resume lookup');
requireText('window.addEventListener("pagehide"', 'Save playback state before page unload');
requireText('miniAudio.currentTime = resumeAt', 'Restore playback position when the song is reloaded');

// Song Description Builder must call the backend assistant and retain a safe error path.
requireText('async function buildSongDescription()', 'Song Description Builder action');
requireText('callSambathAI("generate_description"', 'Song Description AI backend action');
requireText('target.value=previous', 'Preserve existing Song Description on cancellation/failure');

console.log('Feature contract tests passed: unique IDs, My Songs, Player, Account, Wallet and Community wiring.');


// User-facing generation UI must not expose provider names, account probes, or raw backend diagnostics.
assert.ok(!html.includes('AI Music Model / ម៉ូដែលបង្កើតចម្រៀង'), 'Provider implementation must remain hidden from users.');
assert.ok(!html.includes('HeartMuLa · Khmer Lyrics Music'), 'Provider name must not appear in the song creation UI.');
assert.ok(!html.includes('Could not verify HeartMuLa right now'), 'Technical provider verification errors must not be user-visible.');
assert.ok(!html.includes('musicProviderHint'), 'Provider readiness diagnostics must not be rendered.');
assert.ok(!html.includes('Lyric sync storage is not ready yet. The backend migration must be applied first.'), 'Backend migration details must not be user-visible.');

assert.ok(!html.includes('HeartMuLa confirms acceptance'), 'Provider name must not appear in user-facing generation messages.');
assert.ok(!html.includes('HeartMuLa បញ្ជាក់ថាបានទទួលសំណើ'), 'Provider name must not appear in Khmer generation messages.');
assert.ok(!html.includes('AI Music Model ដែលបានជ្រើស'), 'Internal model implementation details must not appear in user guidance.');
assert.ok(!html.includes('API route /api/v1/assistant មិនត្រូវបានរកឃើញ'), 'Backend route diagnostics must not appear in assistant messages.');


// Android field-test regressions reported by the owner.
requireText("let sambathLibraryPlaylist = [];", "Library playlist state");
requireText("async function resolveSelectedSongAudioUrl", "On-demand audio URL resolution");
requireText("jobs.forEach(job => {  \n      if (!job.task_id) return;", "Immediate Play button creation for completed library songs");
requireText("return playLibraryTrackAt(nextIndex, true)", "Full Player next track fallback to Library");
requireText("return playLibraryTrackAt(currentIndex - 1, false)", "Full Player previous track fallback to Library");
requireText(".song-menu,.playing-queue,#songDetailsPanel,#songMetadataEditor,#songDownloadStudio,#sambathRemasterPanel{z-index:2147483601!important}", "Player overlay stacking");
requireText("#fullPlayer .full-player-cover{width:100%!important", "Expanded Full Player artwork");
console.log("Android field-test regression assertions passed.");


// Membership Center: show server-verified account state and make the summary card actionable.
for (const id of ["membershipCurrent","membershipCurrentName","membershipCurrentMeta","membershipDetails","membershipDetailStatus","membershipDetailPlan","membershipDetailEnd","membershipViewPlans"]) requireId(id);
requireText('async function loadAccountMembership(session)', 'Authenticated membership loader');
requireText('/api/v1/account/membership', 'Membership summary API');
requireText('await loadAccountMembership(session)', 'Refresh membership after login');
requireText('renderMembershipSignedOut()', 'Reset membership summary after logout');
requireText('aria-expanded', 'Accessible expandable membership details');
requireText('No active membership', 'Honest empty membership state');
console.log('Membership Center contract tests passed.');

requireText('e.status===404', 'Membership API pending deployment handling');
requireText('Membership កំពុងរង់ចាំការភ្ជាប់ Backend', 'Clear Membership backend rollout status');


// Full Player reliability: menu, guarded playlist navigation, shared audio and event isolation.
for (const id of ["fullPlayerMore","fullPlayerFavorite","fullPlayerPrevious","fullPlayerNext","songMenu","songMenuClose","miniPlayerFavorite","miniPlayerPlayPause"]) requireId(id);
requireText('function playNextSong(manual = true)', 'Shared next-track handler');
requireText('async function playPreviousSong()', 'Shared previous-track handler');
requireText('event.stopPropagation()', 'Player controls must not bubble into parent tap targets');
requireText('miniAudio.preload = "auto"', 'Audio preload configuration');
requireText('sambathTrackSwitchBusy', 'Double-tap track-switch guard');
requireText('justify-self:center!important', 'Centered Full Player Favorite button');
requireText('env(safe-area-inset-top,0px)', 'Safe-area aware mobile app header');

// Logout privacy: clear the previous account's UI and device-only personal caches.
requireText('function showSignedOut()', 'Signed-out UI reset');
requireText('accountCoverImage', 'Profile cover reset');
requireText('accountAvatarImage', 'Profile avatar reset');
requireText('localStorage.removeItem("sambath_ai_music_playback_v1")', 'Playback cache cleanup on logout');
requireText('window.__sambathAccountId = null', 'Clear current account identity on logout');

requireText('function clearSignedOutProfileFields()', 'Signed-out profile privacy cleanup helper');
requireText('clearSignedOutProfileFields();', 'Run profile cleanup during logout');
