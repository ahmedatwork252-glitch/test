# MahawiPlay • feature/mahawi-tulip

1. Extended existing HTML audio, queue, resume and Audius integration with Media Session, speed, sleep and sequential crossfade. Node 24 server, uploads and dashboard. Syntax checks passed. No attached patch. New runtime dependencies and models: none.
2. Tulip layout, motion switch and partial Arabic labels. JS syntax passed. Browser check pending.
3. Reorder playlists in Edit and reorder the queue by drag or Alt+arrows. Back up references through Profile. Existing LRC sync, RTL, timing and size retained. tulip, lyrics and v8 tests passed.
4. Local catalog ranking for mood and taste. No external AI model or API. Arabic, empty, restricted and taste fixtures passed.
5. One owner room per server, 4-hour codes, 30 guests, shared uploads, polling, reactions and suggestions. node web-tests/origin.mjs passed with isolated temporary data.
6. Optional server-key YouTube Data search and visible online embed. Separate offline copies for explicitly authorized uploads only. Origin tests passed for key absent and offline denial/allow. Live Google not tested.
