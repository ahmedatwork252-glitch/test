# MahawiPlay • feature/mahawi-tulip

1. Extended existing HTML audio, queue, resume and Audius integration with Media Session, speed, sleep and sequential crossfade. Node 24 server, uploads and dashboard. Syntax checks passed. No attached patch. New runtime dependencies and models: none.
2. Tulip layout, motion switch and partial Arabic labels. JS syntax passed. Browser check pending.
3. Reorder playlists in Edit and reorder the queue by drag or Alt+arrows. Back up references through Profile. Existing LRC sync, RTL, timing and size retained. tulip, lyrics and v8 tests passed.
4. Local catalog ranking for mood and taste. No external AI model or API. Arabic, empty, restricted and taste fixtures passed.
5. One owner room per server, 4-hour codes, 30 guests, shared uploads, polling, reactions and suggestions. node web-tests/origin.mjs passed with isolated temporary data.
6. Optional server-key YouTube Data search and visible online embed. Separate offline copies for explicitly authorized uploads only. Origin tests passed for key absent and offline denial/allow. Live Google not tested.
7. Existing SimpMusic v2.8.0 d21029343cb953505b2adeb94a9713dc121cef46, core 7f5fa88fdd427b9733fa645319e11da13f25471d. Applied both patches to a fresh checkout. Generated manifest, picker and custom catalog checks passed. Foreground playback for one picked audio document added to the tulip menu. No separate client. Custom Home uses metadata only. Gradle 9.8.1 distribution unreachable here and SDK missing. No compiled APK, phone test or distribution clearance. Remaining upstream extractor/search/download paths require isolation before any release.
