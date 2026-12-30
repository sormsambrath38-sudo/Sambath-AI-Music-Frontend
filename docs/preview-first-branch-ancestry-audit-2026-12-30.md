# Integration branch ancestry audit (2026-12-30)

## Existing implementation branches checked
- `feat/studio-five-tab-production-integration-2026-12-30`: head `f1043d678e79f11e8f651066cfd5046eb96e6cfc`; contains a production-sized `index.html` (727,505 bytes in tree metadata).
- `feat/studio-preview-design-implementation-2026-12-30`: head `14f682344ce43cd1e0b9e87398cb1d289749e121`; contains a production-sized `index.html` (738,129 bytes in tree metadata).
- Current `main`: head `05afbb7741d07f52e5e1bdda51829a94db85940f`.
- Current preview-first integration branch: `feat/preview-first-unified-app-2026-12-30`.

## Compare result
Comparing `main` to `feat/studio-preview-design-implementation-2026-12-30` reports:
- status: `diverged`
- branch ahead by 106 commits and behind by 10 commits
- changed files include `index.html`, Android wrapper/configuration, theme files, and multiple browser/API tests.

## Decision
Do not merge or copy the older studio-preview-design branch wholesale. It is materially divergent from current main and includes changes outside the Preview UI scope. Its 738 KB app file cannot be treated as a safe replacement for current main without a fresh audit and reconciliation of all 10 missing mainline commits.

The Preview-first work should continue from current main as the integration base, while importing only the verified presentation pieces and preserving current production runtime. Any port must be reviewed by file/diff and tested before a PR is considered.

## Safety
No merge, deployment, Supabase mutation, Render configuration change, or live AI/music generation was performed during this audit.
