# MahawiPlay Stream

The standalone React, Vite and Tailwind app lives under stream/. Build and setup details are in README.md. The earlier client, server and Android kit remain separate.

- Built Vercel functions, provider clients, chart and search views, detail pages, persistent player, queue, likes and playlist management.
- Node 24 clean install and production build passed. Six Node tests and the Chromium integration test passed. The latter covers synthetic audio, simulated YouTube controls and quota recovery, navigation, playlist persistence, debounce and mobile widths. npm audit returned no known vulnerabilities at test time.
- Live metadata checks reached Deezer and Audius. Deezer returned empty album charts, so the app labels its alternative list based on charting songs. No real YouTube key was used. End-to-end live media playback is unconfirmed. Automatic review stopped a live test after an unfamiliar redirect. Use controlled network testing and verify providers' terms before publication.
- No deployment, merge or native changes. Existing license review and provider permission decisions remain open.

## Problem 1 · Catalog recovery

Read and compared the 32 Stream project files to the branch head. Kept the existing dark layout. Replaced composite chart calls with independent list endpoints. Added strict response checks, separate errors and retry controls, artist albums, fresh preview lookup, disabled preview actions for tracks missing audio, 15-minute metadata caching, a single rate-limit retry, and Vite, Vercel and Netlify proxy routes. The existing server on 8080 is for the older web app.

Chromium through Vite 5173 with live Deezer metadata showed 37 chart tracks, 20 artists, 31 distinct albums derived from tracks when the album chart was empty, Pop 1, Rap/Hip Hop 29, Rock 1, Adele 7, J. Cole 50, Daft Punk 1 and 13 album tracks. Counts are a snapshot. Reopening Pop reused the cached data. The previous requests also returned some results here, so the original Codespace failure could not be reproduced conclusively. Only catalog and proxy work is in this change. No hosting deployment or merge. Await confirmation before Problem 2.

### Problem 1 follow-up · Successful but empty responses

Reproduced empty lists for chart, genre, artist and album rankings. Empty results had been retained in the in-memory cache and the derived album list depended on empty track data. Added alternate queries, artist and album ID checks, explicit source labels, genre-filtered Audius tracks and a retry action.

Production build, 13 Node tests and the Chromium suite passed. With ranking and artist album lists forced empty and secondary Deezer searches live, Charts showed 18 songs and 12 albums. Adele returned 25, J. Cole 20 and Daft Punk 23 matching songs. In a separate mobile browser check with all Deezer track searches empty and fresh Audius metadata fixtures, Charts showed 12 tracks, Pop 11, Rap/Hip Hop 12 and Rock 12. No external audio or real API key was used. The original Codespace remains unverified. Await user confirmation before Problem 2.

### Problem 1 follow-up · All Deezer song requests empty

The reported Codespace returned HTTP 200, country IN, and zero tracks from chart, artist and search. Added a status response containing only a boolean, a Vite startup message and an explicit YouTube music lookup for empty results. No quota use for the status check or typing. A selected video opens in the official player without a second search. Build, 14 Node tests and Chromium checks passed with dummy credentials and simulated YouTube. The user's environment and live Google access have not been verified. Waiting for confirmation before Problem 2.
