# Preview-first integration: verified source inventory (2026-12-30)

## Sources inspected
- Preview: `feat/sambath-studio-redesign-preview-2026-12-30:redesign-preview/index.html`
- Production: `main:index.html`
- Integration work branch: `feat/preview-first-unified-app-2026-12-30`

## Verified size and DOM inventory
- Preview HTML: 21,310 characters; 21 IDs.
- Production HTML: 680,775 characters; 429 IDs.
- Shared IDs: exactly `lyrics`, `vocal`, `mood`, and `tempo`.

The shared IDs make a naïve concatenation unsafe: browser APIs such as `getElementById`, labels, event handlers, and production code would resolve to the wrong node depending on DOM order.

## Verified production ownership
- Main app views: `home`, `assistant`, `create`, `songs`, `community`.
- Assistant canonical message list: `assistantChatMessages`.
- Assistant canonical input and send button: `assistantChatInput`, `assistantChatSend`.
- Production send handler: `sendAssistantChatMessage()`.
- Production new-conversation handler: `startNewAssistantConversation()`; the existing New Chat control invokes the canonical clear-chat action.
- Production assistant apply-draft actions: `assistantUseAsLyrics`, `assistantUseAsDescription`.

## Preview-only controls and data
Preview has its own view IDs (`homeView`, `assistantView`, `createView`, `libraryView`, `communityView`), chat IDs (`messages`, `chatInput`, `sendChat`, `newChat`, `sendToCreate`), and create fields (`songTitle`, `description`, `genre`, plus the four colliding IDs).
The Preview includes hardcoded demo conversation content, sample songs, and a Generate button explicitly marked as UI-preview-only. These are not production data or handlers.

## Integration decision
1. Do not concatenate the two full documents or keep duplicate field IDs.
2. Keep Production as the single canonical runtime and data layer.
3. Keep Preview styling/layout as the presentation target.
4. Rename or replace Preview-only fields before mounting Production-owned controls; specifically resolve all four collisions.
5. Mount the canonical Production Assistant message list and composer in the Preview chat layout, retaining Production mode/skill/reference/history/draft controls.
6. Migrate Create Studio only after Assistant navigation and mocked API/history tests pass.
7. Migrate My Music/player and Community in separate testable steps.
8. Do not run real AI provider requests or generation during browser tests. Mock API responses, including rate-limit handling.
9. No DB writes/migrations, Render settings/secrets changes, live provider spending, merge, or deployment are part of this source audit.

## Current limitation
The existing `scripts/preview-production-bridge.js` is an adapter scaffold and is not included by the Preview HTML. It is not an active integration and must not be described as a working feature until it is wired into a unified entry document and tested in a browser.
