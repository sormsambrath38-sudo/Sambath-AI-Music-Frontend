# SAMBATH AI MUSIC — App Preview Parity Audit

Date: 2026-12-30

## Reference UI

Reference implementation inspected:
- Branch: `feat/sambath-studio-redesign-preview-2026-12-30`
- File: `redesign-preview/index.html`
- Blob: `6c15b0ee3cceb690ec2ee288ed0672a73c5ab4c2`

The reference presents five primary destinations: Home, AI Assistant, Create Studio, My Music, and Community. Its visual direction is premium dark/plum surfaces, violet accents, rounded cards, compact mobile navigation, and a mobile-first layout.

## Important limitation of the reference

The reference is a UI prototype, not a production implementation:
- Assistant replies are hard-coded demonstration text; no AI backend is called.
- Generate Music only shows a preview alert; it does not generate audio or charge credits.
- Library entries are static examples.
- Community actions are presentation-only.
- The language icon has no complete language-switching workflow.

Therefore, production features must not be replaced with prototype handlers or static sample data.

## Current production branch inspected

- Branch: `fix/assistant-response-status-metadata`
- Head: `871df987ab21c8d77433e71cdb52663450ba1a29`
- PR #165 remains open, draft, and unmerged.

## Audit findings

### 1. App structure and UI parity
The production app already has separate Home, Assistant, Create, Songs/Library, Community, and Account areas. The Preview's layout can guide presentation, but selectors, navigation, player state, and backend workflows must continue using the production app's existing DOM and state model.

### 2. AI Assistant
Production uses `callSambathAI` and the authenticated `POST /api/v1/assistant` endpoint. Companion chat also manages conversation history and usage metadata. Keep this integration; only align the visual hierarchy, spacing, message layout, and responsive composer with the Preview.

### 3. Create Studio
Production has a more extensive Create workflow than the prototype, including rights confirmation, lyrics guidance, music description, vocal/style/tempo controls, and generation monitoring. Preserve all production fields and generation flow. Apply the Preview's simpler card hierarchy and Simple/Professional presentation without removing required fields or changing API payload semantics.

### 4. Language
The app has a central `applyAppLanguage` controller, a separate `applyCreateStudioLanguage` function, and an account/admin language function. The controller also delegates to common, create, and account/admin translation functions. Additional wrappers and page-specific mappings exist elsewhere in the large HTML file. This distributed translation ownership is a likely source of mixed-language UI, especially for dynamically created content. Before consolidating, map every caller, wrapper, dynamic renderer, and supported locale to avoid breaking existing translations.

### 5. Theme
`theme.js` supports dark, light, system, and scheduled modes and defaults to dark. `theme.css` defines shared theme tokens but also contains many later component-specific overrides. Existing light-mode fixes cover Assistant, Create, Community, Home, and Library areas in part. Further fixes should target audited selectors and contrast pairs rather than append broad, duplicate overrides.

### 6. Mobile behavior
The production app includes Android keyboard/visual-viewport coordination and player-specific layout rules. Preserve these behaviors while aligning header, bottom navigation, card dimensions, scrolling, and text sizing with the mobile Preview.

## Implementation sequence

1. Map the existing production view containers, navigation events, and page-specific renderers against the five Preview destinations.
2. Build a language coverage inventory, including dynamic UI and asynchronous status/error strings.
3. Build a light-mode contrast inventory by section and selector.
4. Implement small, isolated UI changes on this branch; do not replace production app logic with prototype JavaScript.
5. Run existing frontend validation and Android build/test workflows using mocks. No live AI calls, GPU jobs, credit deductions, or production database changes.
6. Review screenshots on mobile and verify Khmer/English switching, Day/Night readability, chat submission, player behavior, and navigation.
7. Keep changes in a draft PR for review. Do not merge or deploy without explicit authorization.

## Safety boundary

This audit does not authorize production database changes, Render configuration or secret changes, live AI generation, paid provider usage, GPU spending, merging to main, or deployment.


## Follow-up runtime audit — 2026-12-30

### Confirmed language behavior and gaps

- The global controller sets `document.documentElement.lang` and `data-app-language`, then updates the five primary navigation labels and delegates to the common, Create Studio, and Account/Admin translation functions.
- The Create Studio translation function currently has a two-language branch: Khmer when the active language is `km`, and English copy for every other locale. This is consistent with the app's existing English fallback notice for incomplete locale packs; do not describe the other locales as fully translated.
- The common UI translation wrapper updates a substantial set of Account, Assistant companion, Song Metadata, Remaster, and Full Player labels. Several independent handlers and asynchronous status functions still assign literal Khmer/English strings directly. A language switch after those messages have rendered may leave an old-language status visible until that operation runs again.
- Full Player lyric rendering and synchronization status are updated by asynchronous audio / API events. Their content is not fully re-rendered by the global language controller. This is a concrete dynamic-language coverage gap to address with a narrow, state-aware solution rather than a broad rewrite.

### Confirmed theme audit limitation

- Current theme styles use shared variables, but later component-specific rules and inline styles can override them.
- The new browser check currently confirms that selected text elements exist and have non-transparent foreground colors. It does not calculate foreground/background contrast ratios and therefore does not prove WCAG AA compliance.
- A valid contrast test must resolve the effective background through ancestor layers (including transparency), calculate relative luminance, and check normal text at 4.5:1 and large text at 3:1. Do not infer a passing contrast score from a non-transparent color alone.

### Safe next implementation slice

1. Add a small, testable language-refresh contract for dynamic Full Player status and lyric placeholders, preserving the current song, timing, playback position, and synchronization state.
2. Add browser tests that switch Khmer/English after an async status has been rendered and verify that the visible status changes without restarting playback or issuing a live API request.
3. Upgrade the light-theme test to calculate actual contrast ratios for representative text/background pairs in Home, Assistant, Create, My Music, and Community. Resolve transparent backgrounds before scoring.
4. Keep all tests mocked. No changes to generation, credit accounting, Supabase, Render, or provider usage are part of this slice.

