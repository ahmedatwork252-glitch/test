# MahawiPlay • feature/mahawi-tulip

1. Extended existing HTML audio, queue, resume and Audius integration with Media Session, speed, sleep and sequential crossfade. Node 24 server, uploads and dashboard. Syntax checks passed. No attached patch. New runtime dependencies and models: none.
2. Tulip layout, motion switch and partial Arabic labels. JS syntax passed. Browser check pending.
3. Reorder playlists in Edit and reorder the queue by drag or Alt+arrows. Back up references through Profile. Existing LRC sync, RTL, timing and size retained. tulip, lyrics and v8 tests passed.
4. Local catalog ranking for mood and taste. No external AI model or API. Arabic, empty, restricted and taste fixtures passed.
5. One owner room per server, 4-hour codes, 30 guests, shared uploads, polling, reactions and suggestions. node web-tests/origin.mjs passed with isolated temporary data.
6. Optional server-key YouTube Data search and visible online embed. Separate offline copies for explicitly authorized uploads only. Origin tests passed for key absent and offline denial/allow. Live Google not tested.
7. Existing SimpMusic v2.8.0 d21029343cb953505b2adeb94a9713dc121cef46, core 7f5fa88fdd427b9733fa645319e11da13f25471d. Applied both patches to a fresh checkout. Generated manifest, picker and custom catalog checks passed. Foreground playback for one picked audio document added to the tulip menu. No separate client. Custom Home uses metadata only. Gradle 9.8.1 distribution unreachable here and SDK missing. No compiled APK, phone test or distribution clearance. Remaining upstream extractor/search/download paths require isolation before any release.

## Verification and next session

- Run `node web-tests/origin.mjs` and `node web-tests/tulip.mjs` from the repository root. The origin test creates isolated test data and a fresh password. It covers same-origin checks, roles, malformed audio, range requests, editing, featuring, offline permission changes, no-key behavior, membership, stale room controls, deletion and logout.
- Passed the catalog-v4, lyrics, provider-v7, v6, v7 and v8 Node fixtures, 4 Python backend tests and 3 policy tests. The 22-module app graph linked. An isolated TLS login returned the Secure, HttpOnly, SameSite=Strict host cookie and HSTS. Existing license approvals are still pending.
- Browser verification is outstanding. The connected browser refused the test origin and the workspace browser could not load it. Use two independent browser profiles on the same HTTPS origin. Skip onboarding, sign in as owner, upload two permitted recordings, feature a playlist and create a room. Join by code in the other profile. Check pause, seek, reaction and suggestion on both screens. Close and recreate the room, check the old code fails. Test LRC import, RTL, mobile navigation, drag controls, reduced motion, local backup, crossfade and airplane mode after saving an authorized copy. Check YouTube visibility and page hiding only with an authorized server key.
- Audit upstream Android provider entry points, dependency notices and source coverage before release. Verify local picker playback with screen locked, media controls, audio focus loss and headset unplug on a phone. Native Home and web are separate. Android lacks the new shared catalog, dashboard, room and recommendation integration.
- Finish translating dynamic English messages and dialogs, review Arabic with a fluent speaker, then consider checked Somali. No Jamendo, Internet Archive or ccMixter integration. No external AI model. Keep the existing license and distribution checks intact.

## V10–16 follow-up

- V10. Extract the full ZIP, then double-click Start-MahawiPlay.cmd on Windows. Node 24+ required. Temporary owner password printed only in the local window. Tested the launcher from an unrelated folder with node web-tests/start.mjs. Windows shell opening requires a Windows check.
- V11. Added theme and home controls, tulip garden, local time summaries, time capsule and swipe. Month and annual aggregation tests passed.
- V12. Optional Web Audio EQ, bass, dynamic leveling and spectrum. Local matching PCM WAV gapless timeline only. Added timing editor, user translations, rights-confirmed local lyric card export and artwork blur. Timing and WAV fixtures passed.
- V13. Daily mixes, smart queue additions, recommendation explanations, local exact voice commands, saved lyric phrase lookup and studio music letters. Verified catalog identity and daily rotation.
- V14. Shared studio playlist with voting, chat, guest permissions, removal, room-scoped browser blocks, QR invites and round-trip drift correction. QR fixture matched an independent encoder cell for cell. HTTP tests covered voting, chat, disabling chat, block and rejoin.
- V15. Bulk upload, artist renaming, artwork, announcements, owner-only opt-in browser counts, top tracks and local daily recovery snapshots. Verified owner boundaries, deduplication, backup data and malformed artwork rejection.
- V16. SimpMusic CI build and JVM tests succeeded on the initial revision. Added My studio with direct HTTPS upload playback and disabled legacy scraper transport, player, metadata, segment skipping and extractor initialization in generated sources. Clean source patch verification passed. Rebuild required.
