# SAMBATH AI MUSIC — Project Status Audit
**Audit date:** 20 December 2026  
**Frontend branch:** `create-studio-development`

This document separates implemented interface/code from features that still require live provider, database, payment, security, or device testing. A visible button is not proof that its complete backend workflow is production-ready.

## Implemented in the current frontend

- Main navigation is positioned at the bottom of the screen. The Mini Player is positioned above it to avoid overlap; the Full Player remains a full-screen overlay.
- Home page includes AI Companion, Song Blueprint, Song Doctor, and Community Feed preview.
- AI Companion and Song Blueprint now call the authenticated backend AI assistant instead of returning only fixed local sample text.
- Create Studio includes creation paths for existing lyrics, a story, manual creation, and AI-guided selection.
- Lyrics Assistant supports a story brief, language selection, song structure, AI guide, AI lyrics draft review, explicit Apply/Keep Original actions, lyrics review, chorus-hook suggestions, and vocal-direction suggestions.
- Song Description Builder calls the AI assistant and asks before replacing existing description text.
- Vocal, mood, music style, tempo, singing language, duration, instrumental mode, and copyright confirmation controls are present.
- AI assistant responses are now read as text and parsed safely. Non-JSON/HTML responses report HTTP status and content type rather than the generic “unreadable response” message.
- Lyrics Draft extraction recognizes a Markdown-style “Writer's Notes” heading.
- Existing Mini Player, Full Player, queue, song menu, song details, and My Songs interface remain in the project.

## Backend and data foundations already present

- Authenticated backend AI assistant endpoint supports `lyrics_guide`, `generate_lyrics`, `generate_description`, `review_lyrics`, `companion`, `hook_improvement`, and `vocal_direction`.
- Backend music-generation and music-job routes are present.
- Supabase Auth and music-job / music-asset data flows are present in the existing project.
- Song Doctor uses the AI review endpoint and falls back to a local text-based heuristic if AI is unavailable.
- ABA PayWay groundwork exists in the backend branch: environment-variable placeholders, a sanitized readiness endpoint, a SQL migration, and an integration guide. It is not a live payment integration.

## Not yet complete or not yet verified

1. **AI provider availability:** Render environment configuration for `AI_CHAT_API_URL`, `AI_CHAT_API_KEY`, and `AI_CHAT_MODEL` has not been verified from this audit. Without all three, the backend intentionally returns HTTP 503. A live AI request must be tested after configuration.
2. **Khmer singing quality:** The text assistant can request Khmer lyrics and Khmer singing language, but actual pronunciation, melody, and audio quality require real generated-audio tests with the selected music model.
3. **Credit safety:** The generation flow still needs a complete reserve-before-provider, settle-on-success, refund-on-confirmed-failure, idempotency, and recovery audit before real paid usage.
4. **Community Feed:** Current post creation is a local preview only. Public post persistence, feed retrieval, song attachment, photo/video Storage upload, creator discovery, reporting, moderation, blocking, and privacy enforcement are not complete.
5. **Profile photos:** Cover and avatar currently preview locally; persistent Supabase Storage upload and retrieval are not complete. Display name and Bio use Supabase Auth metadata.
6. **ABA PayWay:** No merchant credentials are available, the migration has not been applied, checkout is disabled, and no payment has been processed. Sandbox onboarding and callback/signature/status verification are still required.
7. **Subscriptions:** Product pricing, entitlements, recurring billing, renewals, cancellation, failed-payment handling, and refunds need implementation and testing. Annual recurring billing must not be assumed until ABA confirms support.
8. **Lyrics synchronization:** Current Full Player line highlighting is an estimated progression based on total audio duration, not timestamp-aligned lyric synchronization.
9. **Release readiness:** Latest GitHub Actions checks, Android artifacts/signing, PWA deployment, device testing, security review, backup/recovery, and production monitoring must be verified before describing the app as production-ready.

## Recommended completion order

1. Verify the latest frontend syntax/configuration checks and Pages deployment.
2. Check Render health, AI provider environment configuration, and a real authenticated AI request.
3. Test the full Create flow with Khmer lyrics, then generate and listen to actual audio.
4. Audit credit reservation, settlement, failure refunds, and duplicate-request protection before enabling paid generation.
5. Complete My Songs persistence, metadata history, and audio download/share tests.
6. Implement Community Feed backend, Storage, privacy, reporting, and moderation.
7. Complete profile image Storage.
8. Complete ABA PayWay sandbox integration and payment lifecycle tests only after merchant onboarding.
9. Run Android device tests, signing, privacy disclosures, and release checks.

## Important safety boundary

Do not put Supabase service-role keys, ABA API keys, or other private credentials in frontend code or GitHub. Keep provider secrets in the backend environment. Do not enable live payment collection or paid generation until the related server-side checks and failure handling have been tested.

## Update — Create Studio generation experience (20 December 2026)

- Removed the developer-facing Backend Request Preview and raw JSON response panels from the normal Create Studio UI.
- Added a premium generation status card with an animated in-progress indicator, user-friendly success/failure messages, and a My Songs action.
- After the backend accepts a generation task, the frontend polls the authenticated job-status route and refreshes My Songs when a completed audio asset is available.
- The frontend now maps the ACE-Step endpoint-not-found response to a clear service-unavailable message rather than exposing raw provider diagnostics.
- AI Lyrics Draft failures distinguish missing AI provider configuration (HTTP 503) from temporary provider failures (HTTP 502).
- The service-worker cache name was incremented to refresh previously cached app-shell files.
- Automated validation and web asset build passed for the updated frontend. Android packaging and the latest Pages deployment are still being checked.

### Remaining live-service blockers

- The music-generation code still needs a verified RunPod ACE-Step base URL in Render's `ACE_STEP_API_URL`. The backend code cannot correct a stale or incorrect external endpoint by itself.
- The Lyrics Writing Assistant requires valid server-side `AI_CHAT_API_URL`, `AI_CHAT_API_KEY`, and `AI_CHAT_MODEL` values. These were not inspected or changed as part of this code update.
- No GPU was started, no music-generation request was sent as part of this repository update, and no paid service was enabled.


## Update — Community profile identity preview (20 December 2026)

- Added a profile identity row to the Community composer using the account display name and a profile-photo preview when one has been selected locally; otherwise it uses an initial/music fallback.
- Community post preview now renders the author identity and avatar with DOM text nodes (no user-supplied HTML injection) and clearly labels the item as not published.
- Renamed the Community action from “Publish Post” to “Preview Post” in English and Khmer because Community persistence/public distribution is not implemented.
- This is a frontend preview only. Profile image upload to Supabase Storage, shared feed persistence, visibility enforcement, reporting, moderation, blocking, and creator discovery remain incomplete.
