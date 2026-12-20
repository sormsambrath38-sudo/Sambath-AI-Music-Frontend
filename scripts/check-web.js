const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const required = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "capacitor.config.json",
  "icons/app-icon.svg"
];

const missing = required.filter((file) => !fs.existsSync(path.join(root, file)));
if (missing.length) {
  console.error("Missing required app files:", missing.join(", "));
  process.exit(1);
}

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const capacitor = JSON.parse(fs.readFileSync(path.join(root, "capacitor.config.json"), "utf8"));

const checks = [
  [html.includes('id="accountLanguageSelect"') && html.includes('value="auto"') && html.includes('value="zh"') && html.includes('value="ja"') && html.includes('value="th"'), "multilingual selector includes automatic locale, Chinese, Japanese and Thai"],
  [html.includes("const SUPPORTED_APP_LANGUAGES = [") && html.includes('localStorage.setItem(APP_LANGUAGE_KEY,language)'), "manual language selection persists and auto-detects supported device locale"],
  [html.includes('supabaseClient.storage.from("account-media").upload') && html.includes('avatar_url:avatarUrl,cover_url:coverUrl'), "Account avatar and cover are uploaded and persisted in Supabase Storage"],

 [sw.includes("sambath-ai-music-v5"), "refresh cached app after localization update"],
 [html.includes("Some song details need attention") && !html.includes("message=data.error||generationLanguage"), "hide raw generation validation errors"],
 [html.includes("window.applyCommonAppLanguage=apply") && html.includes('s("#fullPlayerQueue","queue")') && html.includes('s("#songMenuVersionHistory","history")'), "Home, Community, Account and Player translations"],
 [html.includes("window.applyCommonAppLanguage?.(language)") && html.includes("navigator.languages"), "app-wide language application and device locale detection"],
 [html.includes("const APP_LANGUAGE_KEY = \"sambath_ai_music_ui_language\"") && html.includes("window.applyCreateStudioLanguage=applyAppLanguage"), "one shared app language preference and Create Studio localization"],
 [html.includes('id="appLangKm"') && html.includes('id="appLangEn"'), "manual Khmer and English app language controls"],
  [html.includes('rel="manifest"'), "PWA manifest link"],
  [html.includes('navigator.serviceWorker.register'), "service worker registration"],
  [html.includes('id="miniPlayer"'), "mini player markup"],
  [html.includes('id="fullPlayer"'), "full player markup"],
  [html.includes('id="accountCoverFile"'), "account cover upload control"],
  [html.includes('id="accountAvatarFile"'), "account profile photo upload control"],
  [html.includes('id="accountProfileEditor"'), "account profile editor"],
  [html.includes('id="accountBirthdayInput"') && html.includes('id="accountBirthdayVisible"') && html.includes('birthday,show_birthday:showBirthday'), "optional birthday profile setting with user-controlled public visibility"],
  [html.includes('id="accountLogoutArea"') && html.includes('id="accountLogoutButton"') && !html.includes('id="logoutBtn"'), "Logout is moved to the bottom of Account"],
  [html.includes('const profileName = session.user.user_metadata?.full_name || "SAMBATH AI MUSIC MEMBER"') && html.includes('accountProfileEmail.hidden = true') && html.includes('signedInEmail.hidden=true'), "signed-in Account hides email address"],
  [html.includes('if(authStatus){authStatus.hidden=true;authStatus.textContent="";}') && html.includes('const logoutArea=document.getElementById("accountLogoutArea");if(logoutArea)logoutArea.hidden=false;'), "signed-in Account hides the login prompt and shows bottom Logout"],
  [html.includes('id="saveAccountProfile"'), "account profile save action"],
  [html.includes('id="createBackButton"'), "localized Create Studio back button"],
  [html.includes('id="vocalLanguage"'), "song vocal language selector"],
  [html.includes(".navlinks{position:fixed") && html.includes("bottom:0"), "fixed bottom navigation bar"],
  [html.includes('<nav class="nav">') && html.includes('</nav>\n<div class="navlinks" id="appBottomNavigation"') && !html.slice(html.indexOf('<nav class="nav"'),html.indexOf("</nav>")).includes("navlinks"), "four-button navigation is outside header and fixed directly to viewport"],
  [html.includes(".nav{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}") && html.includes(".navlinks{position:fixed!important") && html.includes("grid-template-columns:repeat(4,minmax(0,1fr))!important"), "header backdrop-filter cannot capture fixed navigation and all four tabs stay at bottom"],
  [html.includes("bottom: calc(84px + env(safe-area-inset-bottom))"), "mini player positioned above bottom navigation"],
  [html.includes("const raw=await response.text()") && html.includes("contentType.includes(\"text/html\")"), "AI assistant response diagnostics"],
  [html.includes("callSambathAI(\"companion\"") || html.includes("callSambathAI(\'companion\'"), "AI Companion backend integration"],
  [html.includes("callSambathAI(\"lyrics_guide\"") || html.includes("callSambathAI(\'lyrics_guide\'"), "AI Song Blueprint backend integration"],
  [html.includes('id="generationMessage"') && html.includes('id="generationProgress"'), "user-facing music generation progress UI"],
  [html.includes("async function monitorGeneratedSong") && html.includes("/api/v1/music/jobs/"), "automatic music job status monitoring"],
  [html.includes('id="cfComposerAvatar"') && html.includes('id="cfComposerName"'), "Community composer shows account avatar and display name"],
  [html.includes("async function loadCommunityFeed()") && html.includes("/api/v1/community/posts?limit=20"), "Community Feed loads real posts from authenticated backend"],
  [html.includes("async function previewCommunityPost()") && html.includes("/api/v1/community/posts"), "Community Publish uses authenticated backend API"],
  [html.includes("ACE_STEP_ENDPOINT_NOT_FOUND"), "friendly ACE-Step unavailable message"],
  [!html.includes('id="requestBox"') && !html.includes('id="requestPreview"') && !html.includes('id="backendResponse"'), "hide developer-only generation JSON panels"],
  [html.includes('const instrumental=getSelected("instrumental").includes("Instrumental Only")'), "instrumental-only generation validation"],
  [html.includes('id="lyricsDraftReview"'), "non-destructive AI lyrics draft review panel"],
  [html.includes('id="applyLyricsDraftButton"'), "explicit AI draft apply action"],
  [html.includes('id="reviewLyricsButton"'), "AI lyrics review action"],
  [html.includes('id="hookImproveButton"'), "AI chorus hook improvement control"],
  [html.includes('id="vocalDirectionButton"'), "AI section-by-section vocal direction control"],
  [html.includes('function improveSongHook()'), "AI hook improvement request handler"],
  [html.includes('function buildVocalDirection()'), "AI vocal direction request handler"],
  [html.includes('function getSingingLanguageName()'), "detected singing-language context"],
  [html.includes('function assistantUiText(khmerText,englishText)'), "Khmer and English AI feedback localization"],
  [html.includes('function detectCreateLanguage(text)'), "script-based multilingual language detection"],
  [html.includes('value="Arabic">العربية'), "expanded international singing-language options"],
  [html.includes('SAMBATH AI MUSIC — Create Studio bilingual UI'), "Create Studio bilingual localization"],
  [html.includes('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>'), "Supabase client loaded as external script"],

  [manifest.theme_color === "#090908" && manifest.background_color === "#090908", "Android and PWA use the approved dark premium background"],
  [pkg.devDependencies["@capacitor/assets"] === "^4.0.0", "Capacitor native icon and splash asset generator dependency"],
  [html.includes("radial-gradient(circle at 50% -10%,#342817 0,#090908 48%)"), "Android bundled web UI uses dark premium champagne-gold background"],
  [html.includes("window.renderFullPlayerLyrics = renderFullPlayerLyrics") && html.includes("window.renderFullPlayerLyrics(currentMiniJob.lyrics || \"\")"), "Full Player lyrics renderer is exposed safely across script scopes"],
  [!html.includes("Payment/Subscription API និងតារាងរក្សាទុកសំណើមិនទាន់បានបង្កើត") && !html.includes("profiles.credits •") && !html.includes("Supabase Auth metadata"), "hide internal implementation details from ordinary account UI"],
  [html.includes("សេវាសមាជិកភាពមិនទាន់បើកដំណើរការទេ") && html.includes("មិនអាចរក្សាទុក Profile បានទេ។ សូមពិនិត្យការភ្ជាប់អ៊ីនធឺណិត"), "friendly account plan and profile feedback"],
  [html.includes('id="refreshLibraryBtn"') && !html.includes('id="refreshLibraryBtn" type="button" onclick="loadSongs()">↻ Refresh') && !html.includes('refresh:"↻ Refresh"'), "My Songs refresh control uses icon only without visible label"],
  [html.includes('playError?.name !== "NotAllowedError"') && html.includes('Playback requires a user tap:') && html.includes('The audio remains loaded for the user\'s next tap'), "mobile autoplay rejection leaves audio ready without a blocking alert"],
  [html.includes('const top = miniPlayer.querySelector(".mini-player-top")') && html.includes('openFullPlayer();'), "Mini Player song area opens Full Player"],
  [html.includes('event.stopPropagation();') && html.includes('if (!currentMiniJob || !miniAudio.src) return;'), "Mini Player playback control remains independent from opening Full Player"],
  [html.includes("function updateSambathMediaSession()") && html.includes("navigator.mediaSession.metadata = new MediaMetadata") && html.includes('album: "SAMBATH AI MUSIC"'), "Android notification and lock-screen media metadata are published"],
  [html.includes('setActionHandler(action, handler)') && html.includes('nexttrack: () => playNextQueuedSong(true)') && html.includes('previoustrack: () =>'), "notification media controls support play, pause, previous and next"],
  [html.includes('miniAudio.addEventListener("play"') && html.includes('miniAudio.addEventListener("pause"') && html.includes('navigator.mediaSession.setPositionState'), "notification playback state and seek position stay synchronized"],
  [html.includes('id="accountChangePassword"') && html.includes('supabaseClient.auth.updateUser({password})') && html.includes('supabaseClient.auth.resetPasswordForEmail'), "Account password update and reset use Supabase Auth"],
  [html.includes('id="accountLanguageSelect"') && html.includes('id="rightsPolicyRules"') && html.includes('const accountCopy='), "Account and Rights Policy support the language selector"],
  [html.includes('auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }'), "Supabase auth session persists and restores on app launch"],
  [html.includes('await refreshAuthState();') && html.includes('if (session) await loadSongs();'), "My Songs reloads after authentication state is restored or changed"],
  [html.includes('refreshAuthState().then(() => loadSongs())'), "My Songs loads automatically during app startup"],
  [html.includes('function syncLibraryPlaybackButtons()') && html.includes('button.setAttribute("aria-pressed",String(playing))'), "My Songs playback buttons reflect the active song and play state"],
  [html.includes('library-song-card.is-playing') && html.includes('NOW PLAYING'), "My Songs highlights the currently playing track"],

  [html.includes('id="accountPrivacyLimit"') && html.includes('Privacy controls and account-data deletion are not available here yet.'), "Privacy UI does not claim unimplemented controls"],
  [html.includes('document.getElementById("refreshLibraryBtn")?.remove()'), "My Songs refresh button is removed"],
  [html.includes('const top = miniPlayer.querySelector(".mini-player-top")') && html.includes('openFullPlayer();') && html.includes('event.key==="Enter"'), "Mini Player song area opens Full Player by tap or keyboard"],
  [html.includes('if (sambathQueue.length > 0 && (!queueAutoNextElement || queueAutoNextElement.checked))'), "Auto Next respects the user's queue preference"],
 [html.includes('function updateLibraryCount(visible,total)') && html.includes('"Showing "+visible+" / "+total+" songs."') && html.includes('updateLibraryCount(visible,cards.length)'), "My Songs count follows Khmer and English UI language"],
 [html.includes('if(document.getElementById("songsList"))applyLibraryFilters();'), "My Songs count refreshes immediately after language changes"],
 [html.includes('body.sambath-keyboard-open #appBottomNavigation') && html.includes('body.sambath-keyboard-open #miniPlayer'), "bottom navigation and Mini Player hide while mobile keyboard is open"],
 [html.includes('window.visualViewport') && html.includes('installMobileKeyboardLayout'), "mobile keyboard visibility is detected using the visual viewport"],
 [html.includes('AI Assistant API route /api/v1/assistant') && html.includes('Render បាន Deploy Backend branch'), "AI Assistant HTTP 404 explains the required Render backend deployment check"],
  [html.includes('id="accountCreditPolicy"') && html.includes('creditPolicy:"Credits are only deducted after a generation is confirmed') && html.includes('planSubmit:"Submit Plan Request"'), "Credit wallet and plan request messages have Khmer/English translations"],
  [html.includes('Your request has NOT been sent. No payment or credits were taken.') && html.includes('Plan selected. Press Submit to send a request only.'), "Membership UI clearly states that no request, payment or credit deduction is processed"],
  [html.includes('s(".home-action-card:nth-child(3) p","doctorCard")') && html.includes('doctorOpen:"Review Lyrics →"') && html.includes('.home-action-card h3{display:block;width:100%'), "Home feature cards use bilingual descriptions and clearer title hierarchy"],
  [manifest.name === "SAMBATH AI MUSIC", "PWA app name"],
  [capacitor.appId === "com.sambath.aimusic", "Android application ID"],
  [capacitor.webDir === "www", "Capacitor web directory"]
];

checks.push(
 [html.includes('id="accountChangePassword"') && html.includes('supabaseClient.auth.updateUser({password})') && html.includes('supabaseClient.auth.resetPasswordForEmail'), "Account password update and reset use Supabase Auth"],
 [html.includes('id="accountLanguageSelect"') && html.includes('id="rightsPolicyRules"') && html.includes('const accountCopy='), "Account and Rights Policy support the language selector"],
 [html.includes('id="accountPrivacyLimit"') && html.includes('Privacy controls and account-data deletion are not available here yet.'), "Privacy UI does not claim unimplemented controls"],
 [html.includes('const top = miniPlayer.querySelector(".mini-player-top")') && html.includes('event.key==="Enter"'), "Mini Player song area opens Full Player by tap or keyboard"],
 [html.includes('if (sambathQueue.length > 0 && (!queueAutoNextElement || queueAutoNextElement.checked))'), "Auto Next respects the user's queue preference"]
);
const failed = checks.filter(([ok]) => !ok);
for (const [ok, name] of checks) {
  console.log((ok ? "PASS " : "FAIL ") + name);
}

if (failed.length) process.exit(1);
console.log("SAMBATH AI MUSIC validation passed.");
