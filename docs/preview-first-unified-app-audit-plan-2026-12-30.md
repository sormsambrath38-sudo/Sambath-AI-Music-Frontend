# Preview-first unified app — audit and implementation plan
Date: 2026-12-30
Branch: feat/preview-first-unified-app-2026-12-30
Base: main

## Decision
Use the approved Studio Redesign Preview at `redesign-preview/index.html` as the visual and interaction shell. Integrate proven production capabilities from the current production `index.html`. Do not replace real services with preview demo handlers.

## Audited sources
- Preview: branch `feat/sambath-studio-redesign-preview-2026-12-30`, file `redesign-preview/index.html`, 21,310 bytes, blob `6c15b0ee3cceb690ec2ee288ed0672a73c5ab4c2`.
- Production baseline: `main:index.html`, 680,775 bytes, blob `3823f49563f16e928c588157a3a60be78f1dbf43`.
- Existing production Android wrapper points to the GitHub Pages app; do not change its URL/package in this workstream without a separate audit.

## Preview-only behavior that must be replaced
- Assistant uses a hard-coded demo response and does not call the backend.
- Generate button displays a preview-only alert; no real generation or credit accounting.
- Home and My Music contain static sample songs.
- Preview model selector is illustrative and must not imply a provider is available unless production configuration confirms it.
- Preview's simple navigation does not cover all production account/admin/player surfaces.

## Production capabilities to preserve and map
- Supabase browser client and authenticated session.
- Authenticated assistant endpoint `POST /api/v1/assistant`.
- Assistant conversation list/create/message history and conversation ID handling.
- Music generation endpoint `POST /api/v1/music/generate`, job polling and job/library retrieval.
- Existing credit reservation/settlement behavior and idempotency safeguards; no changes to accounting.
- Existing audio element, Mini Player, Full Player, playback queue, downloads and lyrics synchronization.
- Community feed, profile/account/settings and admin surfaces.
- Khmer/English language controller, theme preferences, mobile keyboard/viewport handling.

## Implementation sequence
1. Create a Preview-to-Production element and event mapping inventory. Identify exact DOM IDs, handlers, state and API dependencies for each Preview destination.
2. Establish the Preview shell and route/view mapping without deleting production feature containers or changing backend contracts.
3. Integrate AI Assistant with the existing authenticated API/history flow; remove all demo responses. Test with mocked API only.
4. Integrate Create Studio form with the existing generation payload, provider availability checks, job polling and credit UX. Do not make live generation calls.
5. Integrate My Music and player surfaces using existing real library/audio/player state; preserve playback across navigation.
6. Integrate Community and Account destinations without duplicating or bypassing production authorization.
7. Verify Khmer/English, Dark/Light/System themes, responsive mobile layout, Android WebView and accessibility.
8. Run frontend validation, Playwright browser tests and Android Debug APK build. Review diff and CI before proposing merge.

## Safety constraints
- No production database writes/migrations, credit adjustments, Render configuration/secrets, provider calls, paid AI/GPU generation or deployment as part of the audit.
- Do not touch SAMBATH-OWNER-CENTER.
- Keep changes isolated to this branch and submit a PR for review; do not merge until tests pass.
- Any feature whose API contract or UI ownership is unclear remains unmigrated until inspected rather than guessed.

## Acceptance criteria
- The app visually follows the approved Preview shell and navigation.
- Every visible action is backed by a real production handler or is clearly disabled/unavailable; no fake success.
- AI Assistant uses authenticated backend responses and persisted conversation history.
- Music generation uses the existing backend/credit flow; browser tests mock it and do not spend credits.
- My Music, MP3 playback, Mini/Full Player and navigation preserve current playback.
- Language/theme changes update visible dynamic UI without resetting active work.
- Existing auth, admin and security boundaries remain intact.
