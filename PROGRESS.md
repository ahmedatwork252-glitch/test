# MahawiPlay • feature/mahawi-tulip

1. Extended existing HTML audio, queue, resume and Audius integration with Media Session, speed, sleep and sequential crossfade. Node 24 server, uploads and dashboard. Syntax checks passed. No attached patch. New runtime dependencies and models: none.
2. Tulip layout, motion switch and partial Arabic labels. JS syntax passed. Browser results below.
3. Reorder playlists in Edit and reorder the queue by drag or Alt+arrows. Back up references through Profile. Existing LRC sync, RTL, timing and size retained. tulip, lyrics and v8 tests passed.
4. Local catalog ranking for mood and taste. No external AI model or API. Arabic, empty, restricted and taste fixtures passed.
5. One owner room per server, 4-hour codes, 30 guests, shared uploads, polling, reactions and suggestions. node web-tests/origin.mjs passed with isolated temporary data.
6. Optional server-key YouTube Data search and visible online embed. Separate offline copies for explicitly authorized uploads only. Origin tests passed for key absent and offline denial/allow. Live Google not tested.
7. Existing SimpMusic v2.8.0 d21029343cb953505b2adeb94a9713dc121cef46, core 7f5fa88fdd427b9733fa645319e11da13f25471d. Applied both patches to a fresh checkout. Generated manifest, picker and custom catalog checks passed. Foreground playback for one picked audio document added to the tulip menu. No separate client. Custom Home uses metadata only. Local Gradle download unavailable. The later hosted build replaces this initial result.

## Verification and next session

- Run `node web-tests/origin.mjs` and `node web-tests/tulip.mjs` from the repository root. The origin test creates isolated test data and a fresh password. It covers same-origin checks, roles, malformed audio, range requests, editing, featuring, offline permission changes, no-key behavior, membership, stale room controls, deletion and logout.
- Passed the catalog-v4, lyrics, provider-v7, v6, v7 and v8 Node fixtures, 4 Python backend tests and 4 policy tests. The 22-module app graph linked. An isolated TLS login returned the Secure, HttpOnly, SameSite=Strict host cookie and HSTS. Existing license approvals are still pending.
- [Browser and local checks](https://github.com/ahmedatwork252-glitch/test/actions/runs/49131703385) passed on two disposable Chrome profiles, with synthetic PCM WAV audio, muted output and autoplay explicitly enabled. Verified login, upload, listener playback, room reactions, chat, votes, pause, seek, close, saving and playing browser-local audio, Arabic RTL lyric selection and seeking, enabling the EQ, typo search, local artist navigation and theme switching. The test blocks external catalog requests. It does not verify real-world latency, audible quality, microphone, crossfade, background playback or a full offline reload.
- [Windows launcher test](https://github.com/ahmedatwork252-glitch/test/actions/runs/49131703383) passed on Node 26 from another working directory with nested folder names. It started the actual batch file, loaded the web page and verified the data path. Automatic default-browser opening was suppressed for CI.
- [License inventory](https://github.com/ahmedatwork252-glitch/test/actions/runs/49131112040) now has the two missing MIT notices and still rejects 18 exact-version approvals. No reviewer signoffs, distribution flags, owners, license grants or dependency versions were changed.
- Audit upstream Android provider entry points, dependency notices and source coverage before release. Verify the local picker and HTTPS studio with screen locked, media controls, audio focus loss and headset unplug on a phone. Studio streaming and file playback are native. New dashboard, room and recommendation flows use the web experience.
- Finish translating dynamic English messages and dialogs, review Arabic with a fluent speaker, then consider checked Somali. No Jamendo, Internet Archive or ccMixter integration. No external AI model. Keep the existing license and distribution checks intact.

## V10–16 follow-up

- V10. Extract the full ZIP, then double-click Start-MahawiPlay.cmd on Windows. Node 24+ required. Temporary owner password printed only in the local window. Tested the launcher from an unrelated folder with node web-tests/start.mjs. The Windows runner later verified the command file itself.
- V11. Added theme and home controls, tulip garden, local time summaries, time capsule and swipe. Month and annual aggregation tests passed.
- V12. Optional Web Audio EQ, bass, dynamic leveling and spectrum. Local matching PCM WAV gapless timeline only. Added timing editor with relative word retiming, user translations, rights-confirmed local lyric card export and artwork blur. Timing and WAV fixtures passed.
- V13. Daily mixes, smart queue additions, recommendation explanations, local exact voice commands, saved lyric phrase lookup and studio music letters. Verified catalog identity and daily rotation.
- V14. Shared studio playlist with voting, chat, guest permissions, removal, room-scoped browser blocks, QR invites and round-trip drift correction. QR fixture matched an independent encoder cell for cell. HTTP tests covered voting, chat, disabling chat, block and rejoin.
- V15. Bulk upload, artist renaming, artwork, announcements, owner-only opt-in browser counts, top tracks and local daily recovery snapshots. Verified owner boundaries, deduplication, backup data and malformed artwork rejection.
- V16. SimpMusic CI build and JVM tests succeeded on the initial revision. Added My studio with direct HTTPS upload playback and disabled legacy scraper transport, player, metadata, segment skipping and extractor initialization in generated sources. Clean source patch verification passed. After switching to installed JDK 21 and correcting the MediaPlayer context overload, the [Android check](https://github.com/ahmedatwork252-glitch/test/actions/runs/49131469977/job/151135304625) built a debug APK, checked that the file existed and passed the Compose JVM tests in 8m 34s. Native inputs match commit b9530fa5fdafd0b1635e8a8b28f54001d1f0ba7a. No APK was retained or published. Native path checks run on feature pushes separately from web-only PR checks.

## Release blockers

Do not distribute this preview until the existing notice, exact-package and native release reviews are complete. No release switches have been changed. Before release, verify Android hardware playback, authorized YouTube embedding with a restricted server key, live Audius availability, accessibility and localization, and an offline browser cold start. The static Pages workflow cannot serve the owner and room API. No merge, deployment or production signing was performed.

## V17–25 work

- V22. Preserved SimpMusic widgets and car service. Added private offline studio saves, deletion, notification artwork, offline Bluetooth skip and paused-service expiry. Clean native patch test passed. Physical device checks remain.
- V17–18. Floating player and accent control, artwork motion, audio-reactive tulip, EQ presets, stereo balance, A–B repeat, volume wind-down and tested crossfade curves. Source fidelity remains provider-defined.
- V19. Added overlapping lead/backing lines, optional Arabic transliteration (unwritten vowels are unknown), highlight and card colors, focus and landscape modes. Timing and language fixtures passed.
- V20/25. Local prompt-to-playlist preview, similar recordings, voice preferences, automatic genre groups, private diary photos, historical rediscovery, animated monthly/yearly stories and artist-derived aura. Catalog-only tests passed.
- V21. Room-only mutual connections, local nickname list, opt-in studio history, overlap score, owner room lock and permitted live lyric lines. Tested consent, withdrawal, locks and access checks. Guest identities are unverified.
- V23–24. Scheduled publishing gates catalog, room and audio paths. Byte-identical duplicate rejection, live server health, owner session revocation and optional authenticator. Tested timing, RFC code, replay rejection, revoked session and scheduled media denial.
- V24. Browser library and diary export uses a fresh salt and IV, PBKDF2-SHA256 and AES-GCM. Tested round-trip, wrong key and modified data. Server snapshots remain separate, local and unencrypted.

### Verification on 14 December 2026

- [SimpMusic Android build](https://github.com/ahmedatwork252-glitch/test/actions/runs/49224286441/job/151432850214) passed JVM tests, debug compilation and APK existence check in 11m 30s. Native inputs match ff79540e7c3f12bc913163c06cb1786733d1854f. No binary published or retained. Android Auto and widget registrations are inherited. The new studio playback queue is separate and has no verified Android Auto or widget integration.
- [Two-profile Chrome and local checks](https://github.com/ahmedatwork252-glitch/test/actions/runs/49225503838) and [Windows launcher](https://github.com/ahmedatwork252-glitch/test/actions/runs/49225503801) passed. Chrome covered an owner and a listener, synchronized seek and pause, offline copy playback, Arabic transliteration, EQ presets, personal diary save/reopen, theme and misspelled artist search. Real music, microphone, external YouTube embedding, audible quality and hardware performance remain unverified.
- [License review](https://github.com/ahmedatwork252-glitch/test/actions/runs/49225503791) reported 18 packages pending exact approvals. No dependency or model was added. The native distribution policy remains closed. Do not publish, merge or deploy this preview.
- Scope limits include room-only connections with local remembered names, manual translated lyrics, approximate Arabic transliteration, private browser backup of references and diary only, and optional device speech recognition. Server recovery snapshots are separate hard links and require independent disk protection. The quality setting applies only to compatible personal servers. Recommendations and stories rely on the user's actual catalog and local listening data.

### V26
Owner-only Gemini DJ, opt-in catalog shortlist, dark orb console and masked Windows launch option. No SDK added. Mock selections, denied guest access, absent key and normal launcher tested. Live Gemini and masked Windows prompt unverified. Existing Android and release limits unchanged.

### V27 web refresh
Faster pale startup screen, fewer home shortcuts, organized settings, responsive surfaces and assistant voice controls. Speech uses installed browser voices on assistant open with mute and greeting preferences. Multi-mood filtering, deduplication, varied artists, skip and recent-play penalties, follow-up picks and explicit playback commands. Local checks passed. Browser pair now checks desktop and phone-width assistant, greeting and a studio selection. Hardware speech, live Gemini and native UI outside these checks.

V27 verification. Ran isolated owner and listener in headless Chromium 138 at 1360 and 390 widths. Corrected hidden welcome heading found in screenshots and retested visible greeting, assistant controls, selected fixture, room playback, offline audio, diary, search, lyrics and settings. Simulated speech checked one greeting and a reply. Separate legacy smoke script requires the missing Node Playwright package. Main advanced independently and GitHub reports this PR is not mergeable. Preserve upstream changes during future reconciliation.

### V28 shared Gemini
Single-server encrypted DJ configuration, owner-only management, rotating one-time codes, browser revocation, shared UTC budget and opt-in web DJ. See README for trust boundaries. Run node web-tests/shared-dj.mjs with fake credentials. Verified simulated upstream calls across restart, replay rejection, revocation, anonymous access, disconnect, daily limit, owner dashboard controls, connection test and mobile-width pairing. Chrome owner/listener regression passed. No real key, billing, deployment or native changes. Main branch divergence remains.

Codespaces preview fix. The launcher derives the external HTTPS origin from the Codespaces environment and keeps the HTTP listener on loopback. Simulated forwarding, owner cookies, rejection of unrelated hosts and origins, desktop startup, origin and shared DJ tests passed. Live private Codespace not accessed.

### V29 Studio web design
Restored the supplied DJ stylesheet and existing Figma layout, adapted the older HTML lyrics disclosure and updated the current service worker cache instead of reverting to v15. The optional floral-photos.css was absent. Retained pairing, splash, Gemini and Codespaces. Checked desktop and 390px views in Chromium, pair playback, offline, lyrics, dashboard navigation, shared DJ and simulated Codespaces.
V30 owner login diagnostics. Preview IDs, conditional authenticator input and separate origin, credential and cookie errors. Tested rejection, pasted password whitespace, Chrome pair and simulated Codespaces.

### V31
Windows and Codespaces launchers use one-time owner links. Preview browsers remember owner access for 30 days. Regular links grant no admin access. Explicit authenticator and manual server password settings remain enforced. Tested isolated startup, link replay rejection, restart, persistent sign-out, simulated Codespaces, shared DJ and Chromium with separate owner and listener profiles. No live Codespace or Windows auto-open test.

### V32 web settings
Replaced the separate dashboard with searchable Settings, direct AI settings, Shared music, Home highlights and Storage & devices. Daylight mode is opt-in and remembered. Server permissions remain in place. Checked Settings and key persistence after server restart with a synthetic credential in Chromium. Listener could not see the key input. Reviewed phone-width and desktop screens and ran browser-pair, start, codespaces, origin, shared-dj, dj, tulip, lyrics, v8 and provider-v7. No live Gemini key or physical phone used.

### V33 Codespaces sign-in
Handle a loopback Origin or a removed Origin at the forwarding boundary. Require the exact browser origin plus same-origin Fetch Metadata or, when missing, the ephemeral proof from the uncached catalog. Retain host, owner link, cookie and permission checks. Simulated a rewritten origin with no Fetch Metadata in Chromium and verified login, owner health, AI settings, restart and listener permissions. Live private Codespace not accessed.

### V34 YouTube web settings
Separate YouTube Data API key in the encrypted server store, owner-only settings, optional listener search, test, replace and disconnect. Existing visible online embed retained. Tested with synthetic keys and simulated Google responses including restart and Gemini isolation. No live Google credentials used.

### V35 web discovery
Short Gemini conversation with one previous exchange, expressive browser speech, Home music chart with region picker, attributed artist suggestions and library matching. Added consent toggles and voice follow-ups. Passed simulated Gemini, YouTube, speech and Chromium flow including library match, chart and embedded player dismissal. Launcher, Codespaces simulation, browser pair, server and local regression tests passed. No live API keys used and no Android changes.

### V36 web
TULIP conversation sheet, MAJESTY greeting, interruptible replies, title and artist fields and in-app player with lyric previews. Used the written brief because the reference images were unavailable. Tested dark and light phone layouts, simulated Google, LRCLIB and voice output, Chromium owner and listener flow, lookup filtering, server, launcher, Codespaces simulation and offline regressions. No live key access or Android changes. No additional web, reminder or weather services.

### V37 web playback
Added TULIP playback mode parsing and a shared music_control handler for audio and official YouTube player methods. Sandboxed visible video in a floating sheet, with separate transport controls and a queue of returned IDs. Tested with simulated IFrame API events and Chromium including offline teardown, audio volume and karaoke. Browser pair, origin, shared DJ, Codespaces, launcher, lyric and provider checks passed. Live YouTube and microphone behavior remain device-dependent and unverified. The YouTube IFrame API script loads when a video opens. No new package, native change or deployment.

### V38 YouTube karaoke
Automatic line and enhanced LRC word highlighting below the visible YouTube player using its official time methods. Includes line seeking, offset, follow, expand and per-selection local LRC import. Tested both themes with a simulated player and simulated lyrics, video switching, no-match, file import, teardown, owner and listener regression. Live YouTube and LRCLIB not tested. The original vocals remain unchanged.

### V39 disc playback and full-screen karaoke

YouTube selections check playable library and catalog metadata, then Audius for a matching song and artist. Only a separate audio recording goes into the shared disc player. No automatic video or audio extraction. Multiple matches offer a choice. Without a match, search again or explicitly opt into a visible video. Added Lyrics only, a responsive disc with reduced motion, direct lyric import and expanded video karaoke.

Passed lyrics, dj, tulip, v8, start, codespaces, origin, shared-dj and browser-pair tests. Chromium with synthetic WAV and LRC fixtures and simulated provider responses verified upload and Audius matching, no iframe on a miss, pause, reduced motion, line seeking, and desktop, portrait and landscape layouts. Live provider playback, real mobile hardware and the Android build remain unverified. No new runtime dependencies. No deployment.
