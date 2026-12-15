# MahawiPlay Stream

The standalone React, Vite and Tailwind app lives under stream/. Build and setup details are in README.md. The earlier client, server and Android kit remain separate.

- Built Vercel functions, provider clients, chart and search views, detail pages, persistent player, queue, likes and playlist management.
- Node 24 clean install and production build passed. Six Node tests and the Chromium integration test passed. The latter covers synthetic audio, simulated YouTube controls and quota recovery, navigation, playlist persistence, debounce and mobile widths. npm audit returned no known vulnerabilities at test time.
- Live metadata checks reached Deezer and Audius. Deezer returned empty album charts, so the app labels its alternative list based on charting songs. No real YouTube key was used. End-to-end live media playback is unconfirmed. Automatic review stopped a live test after an unfamiliar redirect. Use controlled network testing and verify providers' terms before publication.
- No deployment, merge or native changes. Existing license review and provider permission decisions remain open.
