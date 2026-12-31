const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');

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
requireText('function createSongMoodCoverDataUrl(song)', 'No-cost mood-based song cover artwork fallback');
requireText('function applySongArtworkFallback(song=currentMiniJob)', 'Apply generated artwork to Mini and Full Player');
requireText('currentMiniJob.mood=details.song.mood||currentMiniJob.mood||"";', 'Load song mood before rendering cover artwork');
requireText('SAMBATH AI MUSIC</text></svg>', 'Branded generated cover design');

requireText('await miniAudio.play()', 'Audio playback handler');
requireText('miniAudio.currentTime', 'Audio seek/progress handling');

// Account and Wallet: authenticated profile/security and server-sourced balance.
for (const id of ['accountProfileEditor', 'saveAccountProfile', 'accountChangePassword', 'accountResetPassword', 'accountCreditBalance', 'accountCreditStatus', 'accountLegacyCreditNote', 'accountCreditHistoryButton', 'accountCreditHistory', 'toggleAccountSettings']) requireId(id);
requireText('/api/v1/account/credits', 'Credit Wallet backend request');
requireText("/api/v1/account/credits/ledger?limit=30", "Credit Ledger history API request");
requireText("async function loadAccountCreditLedger()", "Credit Ledger history UI handler");
requireText('supabaseClient.auth.getSession()', 'Supabase session check');

// Song Version History: initialize Restore before appending it to the DOM.
const restoreButtonDeclaration = html.indexOf('const restoreButton = document.createElement("button")');
const descriptionAppend = html.indexOf('description.append(', restoreButtonDeclaration);
assert.ok(restoreButtonDeclaration >= 0 && descriptionAppend > restoreButtonDeclaration,
  'Song Version History must initialize Restore before appending it.');

// Community: text/media publishing, signed private media and safe public sharing.
for (const id of ['communityFeed', 'cfPostText', 'cfVisibility', 'cfStatus', 'cfMediaInput', 'cfChooseMedia', 'cfMediaPreview']) requireId(id);
for (const route of ['/api/v1/community/posts', '/api/v1/community/posts/', '/api/v1/community/reports', '/api/v1/community/blocks/']) {
  requireText(route, 'Community API route ' + route);
}
requireText('async function uploadCommunityPostMedia', 'Community media upload handler');
requireText('image/jpeg,image/png,image/webp,video/mp4,video/webm', 'Supported Community media formats');
requireText('function shareCommunityPost(post)', 'Community post sharing');
requireText('SambathNativeDownload.shareText', 'Native Android Community share sheet');
requireText('community-post-', 'Community post deep-link routing');
assert.ok(!html.includes('Photo/video upload is not enabled yet'), 'Enabled Community media picker must not show the old disabled notice.');
requireText('showCommunityDialog({', 'Existing custom Community edit/report/block dialogs remain in place');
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
requireId('songDescriptionDraftReview', 'Reviewable Song Description Draft panel');
requireId('songDescriptionDraftPreview', 'Editable Song Description Draft field');
requireText('function applyPendingDescriptionDraft()', 'Explicit Song Description Apply handler');
requireText('function discardPendingDescriptionDraft()', 'Song Description Draft discard handler');
requireText('pendingDescriptionDraft=answer.trim()', 'Keep generated Description as a separate pending draft');
requireText('target.value=next;', 'Apply Song Description only after explicit user confirmation');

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
requireText("await playLibraryTrackAt(sambathLibraryIndex + 1, true)", "Full Player next track fallback to Library");
requireText("await playLibraryTrackAt(sambathLibraryIndex-1,false)", "Full Player previous track fallback to Library");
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


// Global interface language selector offers 15 locales and clearly discloses English fallback.
assert.ok(html.includes('const SUPPORTED_APP_LANGUAGES = ["km","en","zh","es","hi","ar","fr","pt","ja","ko","vi","th","id","de","ru"]'), 'The 15 supported locale choices must be registered.');
const appLanguageStart = html.indexOf('id="accountLanguageSelect"');
const appLanguageEnd = html.indexOf('</select>', appLanguageStart);
const appLanguageMarkup = html.slice(appLanguageStart, appLanguageEnd);
for (const locale of ["km","en","zh","es","hi","ar","fr","pt","ja","ko","vi","th","id","de","ru"]) {
  assert.ok(appLanguageMarkup.includes('option value="'+locale+'"'), 'Missing interface language option: '+locale);
}
requireText('untranslated sections are shown in English', 'Honest translation coverage and fallback notice');

// Download exports must add metadata to copies while preserving the original audio path.
requireText('function songExportMetadata(song)', 'Shared audio export metadata');
requireText('artist:"SAMBATH AI MUSIC"', 'Embedded artist metadata');
requireText('genre:"Emotional Khmer Music"', 'Embedded genre metadata');
requireText('async function taggedMp3Copy(blob,song)', 'MP3 ID3 metadata copy');
requireText('id3TextFrame("TPE1",metadata.artist)', 'MP3 artist ID3 frame');
requireText('id3TextFrame("TALB",metadata.album)', 'MP3 album ID3 frame');
requireText('id3TextFrame("TCON",metadata.genre)', 'MP3 genre ID3 frame');
requireText('id3Frame("APIC",payload)', 'MP3 cover artwork metadata');
requireText('function encodeWav(buffer,metadata={})', 'WAV metadata encoder');
requireText('["INAM",metadata.title],["IART",metadata.artist],["IPRD",metadata.album],["IGNR",metadata.genre]', 'WAV RIFF INFO metadata');
requireText('await saveBlob(blob,name+"."+originalExt)', 'Original audio is saved without metadata rewriting');
requireText('const exportCopy=await taggedMp3Copy(blob,song)', 'MP3 metadata is applied only to the export copy');
console.log('Language and audio metadata export contract assertions passed.');

requireText('const accountExtraCopy={', 'Extended Khmer and English Account translations');
requireText('set("#accountQuickMenuTitle",d.accountMenu)', 'Account menu language updates');
requireText('set("#membershipTitle",d.membershipTitle)', 'Membership section language updates');
requireText('set("#accountDownloadsCard h3",d.downloads)', 'Download history language updates');
requireText('set("#songDetailsPanel .song-menu-header h3",d.details)', 'Song Details language updates');
requireText('set("#songDownloadStudio .song-menu-header h3",d.downloadStudio)', 'Download Studio language updates');

// Android playback and account-session regressions.
requireText('openSongMenu();', 'Full Player More opens the current song menu without passing the click event as a song');
requireText('event.stopPropagation();\n    toggleCurrentSongFavorite(miniPlayerFavoriteButton);', 'Mini Player favorite tap is isolated from the player surface');
requireText('function clearSignedOutAccountAndPlayerState()', 'Clear account-specific profile and playback presentation after logout');
requireText('window.__sambathAccountId = null;', 'Clear previous account identity from the signed-out UI');
requireText('image.removeAttribute("src")', 'Remove previous account profile and cover image URLs on logout');
requireText('miniAudio.removeAttribute("src")', 'Stop and clear previous account audio on logout');
requireText('const liveIndex = currentMiniJob', 'Reconcile playlist index with the currently selected song before next/previous');
requireText('miniPlayer.querySelectorAll(".mini-player-cover,.mini-player-info")', 'Only Mini Player artwork and song information open Full Player');
assert.ok(!html.includes('const top = miniPlayer.querySelector(".mini-player-top")'), 'Mini Player controls must not be nested in a parent button-like hit target.');
requireText('touch-action:manipulation!important', 'Immediate touch handling for Mini and Full Player controls');
requireId('communityDialog', 'Branded Community action dialog');
requireText('function showCommunityDialog(', 'In-app Community dialog controller');
requireText('function closeCommunityDialog()', 'In-app Community dialog close action');
assert.ok(!html.includes('prompt("Type EDIT to edit or DELETE to remove this post.")'), 'Community post actions must not use browser prompt dialogs.');
assert.ok(!html.includes('prompt("Report reason:'), 'Community reports must use the branded in-app dialog.');
assert.ok(!html.includes('confirm("Block this account?'), 'Community block confirmation must use the branded in-app dialog.');
assert.ok(!html.includes('confirm("Delete this comment?'), 'Community comment deletion must use the branded in-app dialog.');
requireText('function createTaggedMp3ShareCopy(blob,song)', 'Metadata-tagged MP3 share copy');
requireText('frames.push(frame("APIC",payload))', 'Embed cover artwork in shared MP3 ID3 metadata');
requireText('icons/sambath-official-original.jpg', 'Use official SAMBATH artwork when a song has no cover');
requireText('imageBlob.size<=5*1024*1024', 'Bound embedded artwork size before adding it to the MP3');

requireText('textFrame("TPE1","SAMBATH AI MUSIC")', 'Artist metadata in shared MP3');
requireText('textFrame("TALB","SAMBATH AI MUSIC")', 'Album metadata in shared MP3');
requireText('const taggedAudioBlob = await createTaggedMp3ShareCopy(audioBlob,song)', 'Share flow uses tagged MP3 copy without altering original audio');
requireText('async function shareSongFromCommunity()', 'Community song picker action');
requireText('const songs=(data.jobs||[]).filter', 'Community picker lists completed songs');
requireText('song_task_id:communitySelectedSongTaskId', 'Publish Community post with selected song reference');
assert.ok(!html.includes('Song attachment selection is coming next.'), 'Community song sharing must not remain a placeholder.');


console.log('Player controls and signed-out account isolation assertions passed.');

requireText('id="sambath-android-safe-area-and-player-balance-v1"', 'Android status-bar safe area and centered Full Player favorite');
requireText('justify-self:center!important', 'Centered Full Player favorite control');
requireText('min-height:clamp(150px,20dvh,210px)!important', 'Expanded Full Player lyrics panel');

requireText('let sambathPlaybackRequestId = 0;', 'Shared playback request sequencing');
requireText('if(playbackRequestId!==sambathPlaybackRequestId)return false;', 'Ignore stale playlist audio responses');
requireText('if (playbackRequestId !== sambathPlaybackRequestId) return;', 'Ignore stale My Songs audio responses');
requireText('sambathQueue.splice(Math.min(selectedIndex, sambathQueue.length), 0, nextSong);', 'Restore a queued song when a newer playback request supersedes it');
requireText('sambathPlaybackRequestId += 1;', 'Invalidate pending audio loads when signing out');
console.log('Audio playback race-condition assertions passed.');

requireText('const applyBaseAccountLanguage = apply;', 'Extended Khmer and English interface translation layer');
requireText('set("#fullPlayerSyncStart",words.syncStart)', 'Full Player lyric sync control translation');
requireText('set("#songMetadataEditorTitle",words.editSong)', 'Song metadata editor translation');
requireText('set("#sambathRemasterStart",words.remasterStart)', 'SAMBATH Remaster translation');
requireText('set("#communityFeed .cf-head h2",words.communityTitle)', 'Community Feed title translation');
requireText('document.querySelectorAll("#songDownloadStudio .download-format-option small")', 'Download format description translation');
console.log('Extended interface language coverage assertions passed.');

requireText('async function loadMembershipPlans(session)', 'Load active membership plans from the authenticated backend');
requireText('/api/v1/membership/plans', 'Membership plans API integration');
requireText('data.plans', 'Render plans from owner-configured database records');
requireText('No membership plans are active yet.', 'Honest empty Membership state when no plans are configured');
requireText('grid.addEventListener("click",event=>', 'Delegated Membership plan selection for live API-rendered cards');
requireText('Checkout is not enabled', 'Membership selection must not imply a purchase or payment');
console.log('Live Membership plan configuration assertions passed.');

assert.ok(!html.includes('data-plan="monthly"'), 'Sample membership plans must not be hard-coded when no active owner plan exists.');

requireText('Promise.allSettled([', 'Load lyrics independently from optional timing data');
requireText('detailsResponse.json().catch(()=>({}))', 'Safely parse song details response');
requireText('timingResponse.json().catch(()=>({}))', 'Handle missing or non-JSON lyric timing response');
requireText('if(typeof details.song.lyrics==="string" && details.song.lyrics.trim())', 'Populate Full Player from saved song metadata without overwriting cached Lyrics with an empty value');
requireText('Auto-scroll is using estimated line timing.', 'Keep original lyrics visible and provide estimated auto-scroll when synchronization is missing');
console.log('Full Player lyrics loading resilience assertions passed.');

 
// Assistant and Create Studio regressions: keep Title, Lyrics and Description independent.
requireText('function parseAssistantLyricsDraft(answer)', 'Structured AI title/lyrics draft parser');
requireText('replace(/\\r\\n?/g,"\\n")', 'Normalize line endings before parsing AI lyrics');
requireText('const titleIndex=cleaned.findIndex(', 'Extract AI song title separately');
requireText('const lyricsIndex=cleaned.findIndex(', 'Extract AI lyrics separately');
requireText('id="copyLyricsDraftButton"', 'Offer Copy Lyrics independently from Apply Draft');
requireText('id="copySongDescriptionDraftButton"', 'Offer Copy Song Description independently from Apply Draft');
requireText('getAssistantRequestedLanguage(message,story,lyrics)', 'Respect the selected Create Studio language in assistant chat');
requireText('song_description:""', 'Generate a fresh Song Description without stale description input');
requireText('document.addEventListener("DOMContentLoaded",initCreditShortageActions,{once:true})', 'Bind Credit Shortage actions only after modal DOM exists');
requireText('function initCreditShortageActions()', 'Credit Shortage click handler initializer');
requireText('document.querySelector(\'[data-view="account"]\')', 'Credit actions navigate to the Account tab');
for (const id of ['assistantChatMessages','assistantChatInput','assistantChatSend','assistantUseAsLyrics','assistantUseAsDescription','assistantReferenceMaterial']) requireId(id);
requireText('async function sendAssistantChatMessage()', 'Multi-turn AI Assistant chat sender');
requireText('assistantConversationHistory.slice(-12)', 'Bound client-side conversation history');
requireText('callSambathAI("companion_chat",{', 'Every AI Assistant turn uses the single persistent companion chat endpoint');
requireText('const assistantResult=await callSambathAI("companion_chat",{', 'AI Assistant does not switch to one-shot specialist endpoints between turns');
requireText('language:getAssistantRequestedLanguage(message,story,lyrics)', 'AI Assistant uses the selected Create Studio language or detects the latest user message language');
assert.match(html, /function applyAssistantResponseAsLyrics\(response\)/, 'Explicit Apply Assistant response as Lyrics Draft must accept the clicked message response.');
requireText('function applyAssistantResponseAsDescription()', 'Explicit Apply Assistant response as Song Description Draft');
console.log('AI Assistant chat, structured draft, Song Description and Credit modal regression assertions passed.');

const parserStart = html.indexOf('function parseAssistantLyricsDraft(answer){');
const parserEnd = html.indexOf('async function generateLyricsWithAI(){', parserStart);
assert.ok(parserStart >= 0 && parserEnd > parserStart, 'Lyrics draft parser must be present as an isolated function.');
const parserSource = html.slice(parserStart, parserEnd);
const parseAssistantLyricsDraft = vm.runInNewContext(parserSource + '\nparseAssistantLyricsDraft');
const parsedDraft = parseAssistantLyricsDraft('TITLE: New Khmer Title\n\nLYRICS:\n[Verse 1]\nNew lyric line\n\nWriter\'s Notes:\nDo not include this note.');
assert.equal(parsedDraft.title, 'New Khmer Title', 'AI title must be extracted into its own field.');
assert.equal(parsedDraft.lyrics, '[Verse 1]\nNew lyric line', 'AI lyrics must not contain the title or writer notes.');


// AI Creative Companion: bounded multi-turn context, safe reference input and explicit draft apply.
for (const id of ["assistantChatMessages", "assistantReferenceMaterial", "assistantChatInput", "assistantChatSend", "assistantUseAsLyrics", "assistantUseAsDescription", "assistantClearChat"]) requireId(id);
requireText('async function sendAssistantChatMessage()', 'AI Companion send handler');
requireText('const routedAction=assistantSkillActions[assistantSelectedSkill]||"companion_chat";', 'Unified Assistant routes specialist actions and keeps companion chat as the default');
requireText('assistantConversationHistory.slice(-12)', 'Bounded client-side conversation history');
requireText('reference_material:reference', 'Optional reference material sent for high-level analysis');
assert.match(html, /function applyAssistantResponseAsLyrics\(response\)/, 'Explicit Lyrics Draft review action must accept the clicked message response.');
requireText('function applyAssistantResponseAsDescription()', 'Explicit Song Description Draft review action');
requireText('function parseAssistantLyricsDraft(answer)', 'Separate title and lyrics parser');
requireText('function clearAssistantChat()', 'Clear conversation action');
requireText('function initCreditShortageActions()', 'Credit shortage actions initializer');
requireText('if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initCreditShortageActions,{once:true})', 'Credit shortage handlers initialize after DOM is ready');
console.log('AI Companion and Credit Shortage contract tests passed.');
