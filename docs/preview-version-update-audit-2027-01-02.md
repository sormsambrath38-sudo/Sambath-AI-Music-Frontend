# SAMBATH AI MUSIC — Preview / Version Update implementation audit
Date: 2027-01-02
Branch: `fix/ai-chat-history-avatar-preview-parity-2027-01-02`
Review scope: frontend source, approved redesign preview, AI Assistant frontend flow, backend API contract, styles and CI.

## 1. Source of truth

- Approved visual reference: `feat/sambath-studio-redesign-preview-2026-12-30:redesign-preview/index.html` (21,310 characters, 21 element IDs).
- Production runtime: `main:index.html` (large single-page application; the verified inventory dated 2026-12-30 recorded 680,775 characters and 429 IDs at that revision).
- Production styles: `theme.css`, `theme.js`, `preview-parity.css`, `ai-chat-open-avatar.css`, and component-specific styles.
- Backend: `sormsambrath38-sudo/Sambath-AI-Music-Backend`, `POST /api/v1/assistant` and authenticated conversation-history endpoints.

The Preview remains a visual prototype. Its chat response is hard-coded, its New Chat button clears only local demo markup, its Generate button displays a preview-only alert, and Home/My Music contain sample songs. Do not transplant these handlers or demo records into Production.

## 2. Structural and duplication risks

- Preview and Production have different DOM ownership and IDs. The previously verified inventory found only four shared IDs (`lyrics`, `vocal`, `mood`, `tempo`); concatenating the documents would create ambiguous selectors and event ownership.
- Production must remain the only owner of Supabase session state, assistant messages, conversation IDs, Create form state, music jobs, credit checks, library playback, Community data and account permissions.
- The production HTML currently has 71 inline style blocks. The global `theme.css` is approximately 118 KB and contains repeated selectors from successive theme/component refinements. The parity stylesheet is an additional presentation layer. These are real maintainability risks, but selector repetition alone does not prove a rule is redundant: cascade order, specificity, media queries, inline styles and !important rules can make a later rule intentional.
- Do not append more global overrides. For each visual change, identify the winning selector and consolidate only after browser-computed styles and mobile/desktop screenshots prove the replacement is equivalent.

## 3. Preview visual tokens to preserve

Dark reference tokens:
- Background `#100d19`; panel `#191425`; secondary panel `#211a30`.
- Text `#faf7ff`; muted `#b9aecb`; violet `#a77bf4`; secondary violet `#7448bd`.
- Border `#382b4d`; corner radius `22px`.

The existing `preview-parity.css` already maps these tokens into the production theme. Preserve the approved ivory/violet light theme as a separate theme. Do not replace it with the prototype's dark-only styling. Typography, line-height, card density, header dimensions, navigation spacing and text contrast still need computed-style comparison across Home, AI Chat, Create, My Music and Community at mobile and desktop breakpoints.

## 4. AI Assistant verified architecture

Frontend:
- `sendAssistantChatMessage()` authenticates with the current Supabase session, restores the active conversation, calls `callSambathAI("companion_chat", ...)`, renders the assistant reply and reports history/usage status.
- `assistantHistoryRequest()`, `ensureAssistantConversation()`, `startNewAssistantConversation()` and `loadSambathSavedConversation()` own persisted conversation operations.
- `appendAssistantChatMessage()` owns user/assistant message rendering and draft actions.
- The browser suite uses mocked Supabase and backend responses; it does not prove live provider availability or spend credits.

Backend:
- `POST /api/v1/assistant` is authenticated.
- Assistant provider execution is opt-in: the endpoint returns `AI_ASSISTANT_NOT_CONFIGURED` when required provider URL, key or model configuration is absent.
- Provider calls have bounded prompt size, timeout handling, rate-limit responses, budget reservation/settlement and safe reconciliation behavior.
- Conversation history endpoints require authentication and scope records to the current user's ID. The database migration enforces ownership and private RLS.
- Live Render secrets and provider billing/configuration were not inspected or changed. No live AI request was made during this audit.

## 5. Changes in this review slice

- The authenticated profile image test now serves a deterministic local PNG fixture; previously the browser test allowed the example.test image to fail, and the production renderer correctly removed the failed image and showed its fallback. That was a test-fixture failure, not evidence that the assistant API failed.
- AI Chat message avatars are now circular (42px desktop / 40px mobile), with no decorative rim or glow. The extra “CHAT OPEN” pseudo-label was removed to keep the chat surface clean and focused.
- Browser assertions now verify the same authenticated photo is used in the chat and that the avatar remains circular with no border or shadow.

## 6. Next implementation sequence

1. Finish CI for the current slice: browser navigation, language/theme checks, final candidate package and Android debug APK. Investigate every failure before marking the candidate ready.
2. Capture mobile and desktop screenshots for all five destinations and compare computed font family/size/weight/line-height, foreground/background, border radius, card dimensions, gaps and safe-area spacing against the Preview.
3. Build a selector ownership inventory for the 71 inline style blocks and global CSS layers. Consolidate repeated declarations only where browser-computed output is unchanged; remove stale/unused rules only with reference searches and tests.
4. Keep AI Chat on the existing authenticated production endpoint and history API. Add/retain mocked tests for guest login gating, first and subsequent messages, New Chat preservation, Chat History reopen, provider errors, retries and language switching.
5. Verify real provider readiness separately through an authorized, non-generating configuration check. Do not make a live completion request, modify Render secrets, change Supabase, deduct credits or incur provider/GPU costs without explicit authorization.
6. Integrate remaining Preview presentation in small slices: Home, Create, My Music/player, then Community. Keep each slice independently testable and preserve all production controls and authorization.
7. Keep this work in the review branch and draft PR until browser tests and Android packaging pass. Do not merge or deploy as part of this audit.

## 7. Acceptance criteria

- Five primary destinations visually follow the approved Preview without replacing production features with demo content.
- AI Chat uses real authenticated production APIs, preserves prior conversations and exposes clear recoverable errors.
- Khmer/English switching updates static and dynamic text; Day/Night themes remain readable.
- Mobile layout has stable typography, scroll, keyboard and safe-area behavior.
- No duplicate DOM IDs, duplicate event handlers or unverified global CSS overrides are introduced.
- Browser tests use mocks; no production DB, live provider spend, GPU job or deployment is triggered.
