# Preview-to-production DOM and event mapping
Date: 2026-12-30
Branch: feat/preview-first-unified-app-2026-12-30

## Critical finding
The Preview has 21 IDs and Production has 429 IDs, with only four shared IDs: `lyrics`, `vocal`, `mood`, and `tempo`. The shared IDs are not all semantically compatible. In particular, Preview `lyrics` is a plain song lyrics textarea while Production `lyrics` is the actual generation lyrics field; preserve the production control as the canonical field and map Preview UI to it rather than duplicating it.

## Preview destination mapping
| Preview view / control | Production owner / target | Integration rule |
|---|---|---|
| `homeView` | `home`, `homeRecentSongs`, `renderHomeRecentSongs()` | Preview Home shell; populate recent songs from real library data, never static sample songs. |
| `assistantView` | `assistant` | Preview chat layout wraps production assistant state and handlers. |
| `messages` | `assistantChatMessages` | Keep production renderer and persisted history restoration. |
| `chatInput` | `assistantChatInput` | One canonical composer; do not create two inputs. |
| `sendChat` | `assistantChatSend` / `sendAssistantChatMessage()` | Keep auth, API request, busy state, error mapping and history persistence. |
| `newChat` | `assistantClearChat` / `startNewAssistantConversation()` | Keep server archive/create behavior and local fallback semantics. |
| `sendToCreate` | Production Assistant-to-Create actions | Use existing draft review/apply flow; do not concatenate raw chat into description. |
| `createView` | `create`, `builder` | Preview Create Studio shell; retain production builder and Simple/Professional mode. |
| `songTitle` | `title` | Rename or map Preview control; never duplicate title state. |
| `lyrics` | `lyrics` | Keep Production canonical field and its AI review/blueprint attachments. |
| `description` | `songDescription` | Map to production description field and review/apply workflow. |
| `genre` | `style` | Preserve production option values and generation payload mapping. |
| `vocal` | `vocal` | Preview select must not replace production vocal choice buttons without mapping values. |
| `mood` | `mood` | Preserve production enum values used by backend payload. |
| `tempo` | `tempo` | Preserve production values expected by generation API. |
| `key`, `instruments`, `structure` | Production advanced fields | Map only after inspecting exact production controls and payload support. |
| `generate` | Production generation handler | Replace preview alert; keep credit checks, idempotency, job polling and provider validation. |
| `libraryView` | `songs`, `songsList`, library filters | Render real jobs; no static Preview song cards. |
| Preview play buttons | Existing library playback handler | Use production audio/player state, queue and playback persistence. |
| `communityView` | `community`, `communityFeed` | Keep real community API, media upload, creator profile and moderation boundaries. |
| Preview nav `data-view` | Existing five-tab navigation | Translate Preview destinations to production nav IDs and preserve Account access. |

## Existing production assistant behavior to retain
- `callSambathAI(action, extra)` authenticates with Supabase and calls `POST /api/v1/assistant`.
- `assistantHistoryRequest()`, `ensureAssistantConversation()` and `startNewAssistantConversation()` manage conversation persistence.
- `sendAssistantChatMessage()` loads restored history before calling the provider and passes conversation ID.
- `appendAssistantChatMessage()` renders user/assistant messages.
- `assistantFriendlyError()` maps 401, provider rate limit, budget and accounting failures.
- `applyAssistantResponseAsLyrics()` and `applyAssistantResponseAsDescription()` route through editable draft review, not direct overwrite.

## Integration risks
1. Do not copy the Preview's inline script unchanged: it hard-codes a demo assistant answer, preview-only generate alert, sample library content, and a fake New Chat reset.
2. Avoid duplicate IDs and duplicate event listeners. The four coincident IDs do not prove structural compatibility.
3. Production contains many other systems (auth/account/admin, audio player, queue, download studio, membership/credits, community). Do not remove their containers or script dependencies during shell integration.
4. Existing Production script is large and has multiple independent style layers. Scope visual overrides to the Preview shell and migrated components, and inspect computed display/layout behavior before overriding.
5. Production provider 429/token rate limiting is a separate backend/provider issue; UI integration cannot fix it. Do not run live provider calls during UI tests.

## Next implementation slice
Build the Preview shell against the production DOM and route IDs while preserving the production handlers. First migrate Assistant markup with a one-to-one ID map and add browser tests for:
- opening AI Chat and restoring account conversation history;
- sending a message through a mocked authenticated assistant endpoint;
- provider 429 shown as a clear retry-later error, not a fake assistant answer;
- starting a new conversation without losing the current Create Studio draft;
- applying assistant output to Lyrics/Description review without overwriting existing user content.

Only after this slice passes should Create Studio and Library be migrated.

## Follow-up inspection — 2026-12-30

### Assistant markup verification
The production Assistant section is a complete feature surface, not just a composer. It includes:
- Simple / Professional mode controls (`data-assistant-mode`).
- Specialist skill routing (`data-assistant-skill`) for Lyrics, Blueprint, Review, Singability, Vocal Direction and Song Description.
- Reference material input (`assistantReferenceMaterial`).
- Persistent conversation status (`assistantHistoryStatus`).
- Production message renderer (`assistantChatMessages`) and canonical composer (`assistantChatInput`).
- Draft review actions (`assistantUseAsLyrics`, `assistantUseAsDescription`) that preserve user content until the user applies a draft.

### Bridge correction required before activation
The existing bridge is not safe to activate against the standalone Preview markup:
1. Preview uses `lyrics`, while production also uses `lyrics`; the same is true of some other field names. `getElementById()` cannot safely distinguish two copies.
2. Preview's `messages` and production's `assistantChatMessages` are different containers. Forwarding the send click alone would leave the visible Preview chat without production-rendered responses or restored history.
3. Preview's `sendToCreate` currently copies concatenated chat text into Description. Production instead uses explicit editable Lyrics/Description draft review actions.
4. Preview has its own fake New Chat and fake Generate handlers. Those handlers must be removed, not layered with production listeners.
5. Preview Create fields use different values and IDs from production controls. Map values explicitly; do not copy select labels blindly into API enums.

### Revised safe integration sequence
1. Keep the complete production DOM/runtime present as the feature/data layer; retain only one canonical instance of every production ID.
2. Rename Preview-only controls to unique `preview*` IDs and make Preview presentation elements wrappers/slots around production-owned controls, rather than duplicate data fields.
3. Move the production assistant message container and composer into the Preview chat panel (or style those exact nodes as Preview components). Do not mirror messages into a second independent chat state.
4. Keep the production assistant mode, skill chips, reference input, history status and draft-review actions reachable in the Preview layout.
5. Remove Preview's demo send, fake New Chat, fake Generate and sample-only library data before enabling the unified entry page.
6. Add Playwright tests with mocked authenticated assistant/history endpoints. Do not call the real AI provider during UI tests; verify 429 handling separately through a mocked response.
7. Only after Assistant tests pass, migrate Create Studio and then Library/player and Community.

### Verification status
This is a source-level audit update only. The bridge is still not loaded by either app entry point, and no Preview-to-Production browser integration has been claimed or deployed.