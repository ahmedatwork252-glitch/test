# MahawiPlay V8 — delivery and evidence

## Published web release
Source revision 6c8257f63a5536edb0e8acb1e36b8f7b4aa15815:
- https://github.com/ahmedatwork252-glitch/test/actions/runs/49087802879 — required unit tests, browser tests and Pages deployment succeeded.
- https://github.com/ahmedatwork252-glitch/test/actions/runs/49087802879/artifacts/16665380894 — actual desktop/mobile/lyrics/companion screenshots and browser performance JSON.
- https://ahmedatwork252-glitch.github.io/test/ — GitHub Pages deployment target. Independent post-deployment HTTP inspection was not available in the assistant's web tool.
- Audius catalog probe returned HTTP 403; its non-blocking failure is not a successful playback result.
- Separate live audio diagnostic workflow: https://github.com/ahmedatwork252-glitch/test/actions/runs/49087996560 — actual search, Audio playback and seeking, not just catalog retrieval; completed successfully. Audius search returned 14 eligible recordings and two remote recordings played and seeked; Commons search returned 7 eligible recordings and two remote recordings played and seeked. Audio clock advancement and seeking were verified without keys. Earlier trending endpoint HTTP 403 remains a separate issue. Evidence artifact 16664784117.

## Implemented web functionality
- Full-viewport lyrics dialog, large responsive typography, original small-canvas color quantizer, smooth tonal color changes, private raster artwork, genuine word seek and progress, RTL word direction, player controls, size/offset settings, manual scrolling and header swipe.
- Existing LRC/enhanced LRC/JSON/basic absolute TTML supported; standard LRC stays line-only. Persistent normalized timing and metadata saved in existing IndexedDB without changing existing user IDs, playlists or downloads. Imported model timing is marked estimated; confidence carried through when present. No generated/fake times.
- Pinned music-metadata 12.3.5 is bundled using esbuild 0.25.12 at build time. Browser reads local audio tags with parseBlob; no upload or keys. Build produces web/vendor/THIRD-PARTY.txt with library/dependency notices. User can edit local title, artist, album, genre, language and cover. Local catalog cache restoration and typo-tolerant saved search.
- Local fingerprint matching remains independent of cloud; fixture recognition and browser local indexing/clip matching passed.
- Shared queue/favorites controls use existing authenticated Supabase RPCs plus migration 202612130006_v8_favorites.sql, restricted by member RLS. Shared sources can now be owner-mapped Audius or openly licensed Commons recordings. No private library streaming or arbitrary URL substitution.
- Native companion source now loads same two licensed photographs (with credits) rather than drawing vector flower placeholders. Native preview version 8.4.0 preserves IDs/signing. Build https://github.com/ahmedatwork252-glitch/test/actions/runs/49087884417: catalog and database/RLS tests passed; Android compilation not confirmed at report creation. No native emulator or physical screenshots.

## Actual verification
V8 unit tests: palette contrast on red/blue/green/rose/black/neutral pixels, seek offset and clamping, timing kind/provenance, typo-tolerant Somali name fixtures, cache expiration.
V8 browser tests: tagged WAV actual embedded artist, private cover edit, red artwork-derived palette, exact word seek to 1.8s with 200ms offset, progress of individual words, Arabic RTL detection, desktop/mobile lyrics screenshots, volume/position restoration, saved playlist, local recognition, offline reopen and playback. All passed in run 49087802879.
Recognition generated fixtures: 6/6 positive, 3/3 unknown rejected, silence rejected, 56–91ms matching, 1189ms index+test. Not real music or microphone accuracy.
Performance sample: headless Chromium 141, Linux, companion reduced motion, 150 frames over 2.509 seconds, 60.002 FPS, p95 16.7ms, zero frames above 25ms, zero observed long tasks, reported JS heap 13.4MB. Not peak memory or full app/native benchmark.
Database migrations and existing room authorization tests (private invitation, non-host update rejection, third-person Just Us rejection) succeeded in native workflow. New queue/favorites UI has not been exercised against a deployed service.
No real two-user 10-minute drift test, no hardware testing, no real singing alignment test. V7 owner-operated WhisperX adapter retained, now preserving actual confidence. Backend hosting and eligible audio/models required.

## Dependency decisions
Actual integration:
- https://github.com/Borewit/music-metadata — MIT; local file tag extraction and artwork; no hosting/API key; bundled and browser-tested.
- https://github.com/evanw/esbuild — MIT; build tool only; pinned and build succeeded.
- https://github.com/microsoft/playwright — Apache-2.0; CI browser automation; existing pinned runner.
- https://github.com/tranxuanthang/lrclib — MIT server software, existing public API integration; no personal key for retrieval; real lyrics rights separate from server code. Current V8 live retrieval not verified.
- https://github.com/metabrainz/musicbrainz-server — primarily GPL-2.0-or-later; existing public metadata API (not server code vendored), no full audio.
- https://github.com/metabrainz/listenbrainz-server — GPL-2.0; existing public discovery/statistics queries, not streaming.
- https://github.com/supabase/supabase — existing owner-managed auth/database API and SQL RLS; no user developer credentials. Deployment absent.
- https://github.com/m-bain/whisperX — BSD-2-Clause code, existing optional CLI adapter, separate model licenses; validator tests only, model not run.
- https://github.com/navidrome/navidrome — optional existing personal-library provider; server/account configuration needed only for that source, no live server tested.

Reviewed alternatives, not bundled:
- https://github.com/lokesh/color-thief (MIT) and https://github.com/material-foundation/material-color-utilities (Apache-2.0): reviewed color extraction; original dependency-free quantizer retained to avoid overlapping libraries, tested.
- https://github.com/amll-dev/applemusic-like-lyrics and https://github.com/RedSTARO/AMLL_Jetpack_Compose: AGPL-3.0-only, not copied or bundled; original renderer retained rather than combining licenses without a reviewed distribution plan.
- https://github.com/lyswhut/lrc-file-parser (MIT): existing original enhanced parser retained.
- https://github.com/jianfch/stable-ts (MIT), https://github.com/linto-ai/whisper-timestamped (AGPL-3.0): possible alignment alternatives; not installed, no singing/model tests.
- https://github.com/dpwe/audfprint, https://github.com/worldveil/dejavu (MIT), https://github.com/acoustid/chromaprint (license depends on version/build dependencies): reference database algorithms, not global song catalog; original browser worker retained.
- https://github.com/krisk/Fuse (current Apache-2.0): reviewed fuzzy matching; existing original local index improved instead. FlexSearch, Dexie and SQLite not newly integrated; browser uses native IndexedDB, existing native database retained.
- https://github.com/socketio/socket.io (MIT): not installed; existing Supabase authenticated room RPCs and polling reused. True push realtime and deployed two-client testing remain unfinished.
- https://github.com/rive-app/rive-android and https://github.com/rive-app/rive-wasm (MIT runtime code): not installed; existing expressive Canvas/SVG animations retained. Original transparent botanical art set and real mic-driven expression not completed.
This is a selective documentation/license review, not a full source/maintenance/build audit of every requested upstream repository.

## Remaining owner infrastructure and limitations
No ordinary listener API key needed for local playback, local tags, local recognition and imported lyrics. Optional online AudD, Navidrome server account, owner-managed Supabase remain. Audius search and playback sample tests passed; trending endpoint still needs access resolution through documented channels; open audio fallback passed two live recording tests. No paid services created. Hosted alignment requires compute, licensed models, allowed audio and real-language validation. Website cannot host server code.
Unfinished: worldwide authorized streaming, comprehensive catalog/artist photo enrichment, live lyrics retrieval verification, automatic model alignment and singing tests, full live rooms/Just Us, 10-minute drift report, full Android lyrics and recognition parity, emulator/physical tests, comprehensive 60fps benchmarking, full original photorealistic asset set. Backup branch backup-before-v8. No blanket completion claim.
