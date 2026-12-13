# MahawiPlay 8 — build, backend and verification

## What was actually changed
This is an incremental native update of the pinned SimpMusic v2.8.0 source, not a new WebView app. The existing application ID, Media3 player, navigation graph, lyric and download code, Room database and Listen Together engine are retained. The HomeScreen body is replaced with a separate Compose catalog surface rather than an error-only fallback. New data is stored under separate DataStore keys to avoid changing the upstream database schema or deleting user data.

## Build and test
GitHub Actions -> Build MahawiPlay 8 -> Run workflow (main).
The workflow checks the importer, builds Android debug APK and AAB, and attempts KMP unit tests. It packages the patched upstream corresponding source. Only use a green build. The existing debug-signing setup is unchanged; hosted runner debug keys may differ between builds. Never uninstall until you have backed up existing data. For stable signed distribution, configure a dedicated signing key securely in a controlled release build; no key has been generated or committed here.

For a real desktop preview, after applying the same patches on a Windows development machine with the upstream JDK/SDK requirements, run:
    gradlew.bat :desktopApp:run
Optional Windows build is a separate manually selected CI job; it is unverified. Android emulator testing remains supported.

## Supabase (optional, not wired to Android auth)
1. Create a new Supabase development project.
2. Apply supabase/migrations/202612130001_catalog.sql then 202612130002_jam.sql (SQL editor or Supabase CLI).
3. Review RLS and run integration tests before production. The schema is a new cloud schema, not a migration of the local upstream database.
4. On a trusted server, set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY as environment variables. Never share them in chat or place them in the APK.
5. Run python backend/sync_catalog.py. It imports up to 200 monthly chart records per entity from ListenBrainz, with MBID deduplication and artist credits. Re-running upserts metadata; it does not download music, and never adds a playable source based only on metadata.
6. Do not enable cloud features in production until the mobile auth/realtime client is implemented and tested. The migration defaults to deny for unfinished social features.

## Provider and license review
SimpMusic is GPL-3.0; preserve upstream LICENSE/COPYING, legal credits and exact source when distributing builds. Media3 (Apache-2.0), Compose samples (Apache-2.0) and Supabase Kotlin (MIT) are not vendored; existing Media3 and Compose dependencies are reused. MusicBrainz web service uses documented read APIs with a rate-limited client; commercial use requires checking its plans and data licenses. ListenBrainz sitewide statistics reflect its community listens, not global music charts. Wikimedia photos are fetched only when the reported license is CC BY, CC0 or public domain, with attribution. Cover art is not automatically licensed for all purposes. Navidrome's Subsonic API is a proposed optional authorized personal-library integration, not installed. Do not treat provider metadata as permission to stream. Retained upstream playback remains dependent on provider availability and terms. No new DRM or authentication bypass is added.

## Feature status at source commit (no device testing performed)
IMPLEMENTED BUT UNTESTED:
- Independent native Home layout, artist/recording chart, artist search/recordings, licensed portrait lookup, local DataStore catalog cache, favorites/onboarding, song search through native provider, single-player handoff, saved catalog references, limited ranking and recent requests.
- Supabase relational schema, RLS, server-authoritative room create/join/state/queue/transfer/leave RPCs, paginated importer, unit test source, Android build workflow.
REQUIRES CONFIGURATION:
- Hosted PostgreSQL/Supabase, catalog ingestion credentials, real provider access, stable release signing.
BLOCKED:
- Live API verification from build environment, Android and Windows execution, two-account/two-device Jam sync and drift measurements.
NOT IMPLEMENTED:
- Full cloud auth, synchronization, chat, friends and realtime mobile client; independent licensed full-track service; Navidrome client; LLM integration, full eight-signal ML recommendation model, actual playback-event integration, Daily Mix playlists as playable queue, album pages from independent catalog, Wrapped, Connect, Just Us client, full 20-section personalized home, all-screen redesign.
RETAINED UPSTREAM, NOT RETESTED:
- Existing player, media session, lyrics, downloads, library, native search, rooms and overlay. The new code does not guarantee that previously failing YouTube streams now work or that existing social servers are reachable.

No fake song URLs, successful playback simulation, global listener counts or invented catalog entries are included.
