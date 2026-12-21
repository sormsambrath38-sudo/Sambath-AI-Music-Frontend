# SAMBATH AI MUSIC — Master Redesign Implementation Plan

## Official brand
- Official app icon: user-approved uploaded Premium Black & Gold artwork (gold music note/equalizer, AI badge, SAMBATH / AI MUSIC wordmark, rounded black square with gold rim).
- Core identity: Premium Black & Gold; Khmer-first; Your Story. Your Emotion. Your Music.
- Do not replace the approved artwork with a different concept. Prepare platform-safe exports from the approved source.

## Product structure
1. Home — creator dashboard, recent/trending music, quick create, community highlights.
2. Community Feed — posts, music shares, stories, comments, likes, follows, reporting, blocking, privacy controls.
3. Create — simple guided mode (lyrics/story/instrumental) and optional advanced controls.
4. Library — My Songs, liked songs, playlists, albums, search/filter/sort, full player and lyrics.
5. Account — profile, credits/wallet, membership, payment history, settings, security, notifications, support.

## Engineering guardrails
- Preserve existing DOM IDs, data attributes, event handlers, backend API contracts, and Supabase auth behavior unless an audited change is necessary.
- Never commit secrets, service-role keys, signing passwords, or payment credentials.
- Do not enable real payment flows until merchant setup, callback verification, and reconciliation are complete.
- Do not change database schema or deploy production without explicit user approval.
- Work on an isolated branch; use backups and tests before proposing merge.
- Build success is not runtime proof: Android must be tested on a real device and crash logs reviewed.

## Initial implementation
- Add an additive Black & Gold design-token stylesheet, linked after existing styles.
- Navigation update: add a dedicated Community tab while retaining the existing Community Feed DOM and event handlers; keep Home, Create, Library (My Songs), and Account as separate views.
- Next: audit account, feed, create, library, and player behavior; refactor in small tested slices.
- Next: create Android adaptive icon and PWA icon exports from the approved image, validate sizes/manifest/asset links.
