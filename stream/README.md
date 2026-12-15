# MahawiPlay Stream

An independent, mobile-friendly React player in a dark tulip theme. This directory runs on its own. The existing MahawiPlay web server and SimpMusic project are unchanged.

## Run locally

Use Node 24 and npm. From the repository root, run

```sh
cd stream
npm ci
npm run dev
```

Open [localhost on port 5173](http://localhost:5173). The Vite config binds to all interfaces on port 5173, so keep the forwarded port private in Codespaces. Use Ports to open the HTTPS address. The config allows the Codespace hostname when GitHub provides its name and forwarding domain. If Vite blocks the forwarded host, set `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` to the exact host name of the forwarded URL and restart Vite. Do not permit arbitrary hosts. This app uses Vite middleware locally and requires no separate proxy process. Opening index.html directly will not work. The root launch.mjs and server.mjs serve the older web/ app on port 8080, including uploads, rooms, account access and optional AI services. Leave that server off when working on Stream. It has separate credentials and does not handle Stream requests.

**No credentials are required for the base player.** For optional YouTube playback, enable YouTube Data API v3 in a Google project, restrict a key to that API and put the following variable in `stream/.env.local` or in the Vercel environment settings. Restart Vite after changing it.

```dotenv
YOUTUBE_API_KEY=your_server_key
```

Keep this file private. Never use a VITE_ prefix for this key. The standalone app does not inherit credentials from the older server. Never put a key in a URL, chat, client build or Git commit.

### When Codespaces shows “Key missing”

1. Open [personal Codespaces settings](https://github.com/settings/codespaces). Check the exact name `YOUTUBE_API_KEY` under Codespaces secrets and grant access to `ahmedatwork252-glitch/test`. An Actions secret will not populate the development terminal.
2. Stop the whole Codespace at [GitHub Codespaces](https://github.com/codespaces) and reopen it. Start a fresh terminal and run `npm run dev` in `stream/`.
3. Read the startup message or open Search with the query empty. Only key presence is reported. “Key detected” does not verify the key with Google. A bare Node shell only sees the exported environment. Vite also reads the ignored `.env.local` file at startup.
4. Search for a song or artist. If Deezer returns no tracks, press **Search YouTube**. Only that action sends the query to Google. Select a result to open the official visible player. Search results remain in memory. Public sharing can consume the server's YouTube quota, so keep the port private.

## Listen and organize

- Open Home for the current Deezer chart, artists, albums, genres and Audius trending tracks. Chart data varies by territory. When Deezer returns an empty album chart, **Albums behind the hits** shows unique albums from the top tracks.
- Type into Search. Requests start after a 380 ms pause. All shows tracks and associated artists and albums. The Artists and Albums filters search each provider catalog type directly. Tap the artist or album name to open its page. The Audius tab finds independently published tracks.
- The cover or title starts playback. Deezer supplies short previews, capped at 30 seconds and sometimes unavailable. The video icon or **Play full song** sends the artist and title with “official audio” to YouTube and opens the top embeddable result. Its own title remains visible. Relevance, duration, rights and availability can vary. Check the match. Use **Preview** to switch back. New tracks start in their default mode.
- Use the play bar for transport, seek, volume, shuffle and repeat. Shuffle rearranges the queue around the current song. Turning shuffle off preserves the visible order. Repeat cycles through off, all and one. The list-plus action appends to the queue. Open Queue to jump to a track or remove upcoming tracks.
- Use the heart for Liked songs and the plus for playlists. Open Library to create, rename and delete playlists or remove a song. Likes and playlists are local to the browser and origin. Clearing site data erases them. Audio, expiring preview URLs and YouTube search results are excluded from localStorage.
- On iOS, use hardware volume if the browser limits scripted volume. Autoplay restrictions can require pressing Play again. Use a modern browser with JavaScript, browser storage and HTTPS.

## File guide

| File | Responsibility |
| --- | --- |
| [package.json](package.json) and [lockfile](package-lock.json) | Pinned dependencies and scripts |
| [index.html](index.html) and [vite.config.js](vite.config.js) | Entry point, Tailwind and local API routes |
| [api/deezer.js](api/deezer.js) | Compatibility route for older API requests |
| [api/catalog.js](api/catalog.js), [server/catalog.js](server/catalog.js) | Production Deezer and LRCLIB route validation and proxy |
| [vercel.json](vercel.json) and [Netlify function](netlify/functions/music.mjs) | Hosting adapters for the same paths |
| [server/request.js](server/request.js) | Shared JSON, timeout, request filtering and burst limits |
| [api/youtube.js](api/youtube.js) | Server-only key check, optional video search and quota errors |
| [src/api/request.js](src/api/request.js) | Client JSON requests and timeouts |
| [src/api/deezer.js](src/api/deezer.js) | Charts, genres, search, details and preview refresh |
| [src/api/recovery.js](src/api/recovery.js) | Alternate queries for empty charts, genres and artist lists |
| [src/api/audius.js](src/api/audius.js) | Public Audius search, trending, profiles and stream URLs |
| [src/api/youtube.js](src/api/youtube.js) | Video lookup and official IFrame API |
| [src/main.jsx](src/main.jsx) | Hash routes, navigation and shared player state |
| [src/pages/Catalog.jsx](src/pages/Catalog.jsx) | Home, charts, genres, search, artist and album views |
| [src/pages/Library.jsx](src/pages/Library.jsx) | Liked songs and playlist pages |
| [src/components/Music.jsx](src/components/Music.jsx) | Reusable cards, tracks, badges, loading and error states |
| [src/components/YouTubeFallback.jsx](src/components/YouTubeFallback.jsx) | Key presence and explicit search when Deezer has no tracks |
| [src/components/Player.jsx](src/components/Player.jsx) | Persistent transport and visible video dock |
| [src/components/Sheet.jsx](src/components/Sheet.jsx) | Playlist operations and queue |
| [src/hooks/useLibrary.js](src/hooks/useLibrary.js) | Metadata-only storage |
| [src/hooks/usePlayer.js](src/hooks/usePlayer.js) and [queue.js](src/hooks/queue.js) | Playback, cleanup and queue transitions |
| [src/hooks/useResource.js](src/hooks/useResource.js) | Debounce, cancellation and retry |
| [src/style.css](src/style.css), [bloom.svg](public/bloom.svg) and [tulip.svg](public/tulip.svg) | Responsive styling, illustration and logo |
| [Tests](tests) and [dependencies](DEPENDENCIES.md) | Checks, license inventory and [notices](public/notices.txt) |

## Catalog requests and hosting

Open the app through Vite or a host with functions enabled. Choose the matching configuration for the host. Both use the same frontend paths. No Deezer or LRCLIB key is needed for these public requests.

- **Development and local preview** use the Vite proxies in vite.config.js. On networks that require an outbound HTTP proxy, Node 24 supports setting NODE_USE_ENV_PROXY=1 with the network-provided proxy environment variables. Keep these values server-side.
- **Production on Vercel** uses vercel.json to route /deezer/ and /lrclib/ to api/catalog.js. Existing /api/youtube remains server-only.
- **Production on Netlify** uses netlify.toml and netlify/functions/music.mjs. Set the base directory to stream, use Node 24, build with npm run build and publish dist relative to that base. Use netlify/functions relative to that base as the functions directory. Add the optional YOUTUBE_API_KEY only to the function environment. Do not copy Vercel rewrites to Netlify.
- **Diagnostics** open /deezer/chart/0/tracks?limit=50 on the same host. Expect a JSON object with a data array. HTML or a 404 usually means the proxy is missing. Each section displays its own error and Retry action. The browser console includes request details. The LRCLIB proxy is ready for /lrclib/api/get and /lrclib/api/search. This change does not add a lyrics view.
- **Data** uses separate chart track, album and artist requests. Genres request their own chart tracks and artists. Artist details, top tracks and albums load independently. Album details use tracks.data. If the album chart is empty, distinct releases from the displayed tracks fill the album shelf. Missing previews are marked and disabled, with saving and optional video actions preserved.
- **Empty lists** trigger separately labeled alternatives. If the track chart returns zero songs, the app searches for up to three listed artists and checks Deezer artist IDs. It uses Audius trending tracks if that also returns no songs. Genre pages try public Audius tracks with the requested genre and then songs by the featured Deezer artists. Artist pages use Deezer search and albums, then try verified Audius accounts with a matching name. A matching name is not proof of identity. Album searches check the release ID. A provider can still have no matching recordings. No alternate list is presented as an official Deezer ranking.
- **Retry Deezer** checks the original endpoint again. Empty lists are excluded from the metadata cache. **Refresh** keeps nonempty chart and genre metadata in browser memory for 15 minutes. Long-running chart views recheck on navigation or tab return. A rate-limited Deezer request gets one retry after 1.1 seconds. Starting a preview always requests /deezer/track/{id} for a fresh URL. No media files are stored.

## Free Vercel hosting

1. Review provider permissions below before publishing. For eligible personal projects import the GitHub repository into a Vercel Hobby account. Select the branch containing this app.
2. Set **Root Directory** to `stream`, framework to Vite, Node to 24, build to `npm run build` and output to `dist`. The JavaScript entry points under api/ are Vercel functions. Hash navigation needs no rewrite. A static-only host cannot serve the functions.
3. Optionally add YOUTUBE_API_KEY as a sensitive server variable for the target environment. Leave it unset to disable video lookup. Keep paid features off.
4. Deploy when ready. Open the HTTPS address and test `/deezer/chart/0/tracks?limit=50`, Search, a preview, a public Audius track and optional YouTube playback. Rebuild after changing server variables. Confirm usage in the provider dashboards. See the [Hobby plan](https://vercel.com/docs/plans/hobby) and [terms](https://vercel.com/legal/terms).

## Limits and publishing checks

- **Deezer** — Read the [API terms](https://developers.deezer.com/api/terms) and [developer documentation](https://developers.deezer.com/api). Confirm your eligibility, preview and artwork reuse, branding, attribution, territory and public distribution permissions directly with Deezer. A successful public response does not grant publishing rights. The function forwards a fixed set of metadata calls without credentials. It cannot proxy audio, bypass restrictions or fix unavailable releases. It makes no assumption of a guaranteed free quota.
- **Audius** — Review the [API reference](https://docs.audius.co/api/) and [terms](https://audius.co/legal/terms-of-use). Public search and streaming use an app name without a personal key. Limits and access can change. Tracks flagged gated or unstreamable are filtered out. The official stream route can redirect to decentralized content nodes. Their availability, CORS support and network policies affect playback. The client requests cross-origin audio anonymously. No fallback attempts to unlock content.
- **YouTube** — Review the [quota table](https://developers.google.com/youtube/data/determine_quota_cost), [developer policies](https://developers.google.com/youtube/terms/developer-policies) and [minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality). Each full-song lookup uses a search request. Check your own Console limits. Video, native controls, attribution and ads must stay visible. Playback pauses on tab hide and while a modal is open. The app does not separate audio, block ads, download or implement offline playback.
- **Privacy and safety** — Provider requests can disclose searches, IP addresses and browser details. Review privacy, consent, cookie and provider attribution requirements before sharing. Both functions use GET, no-store responses and best-effort per-instance burst protection (90 Deezer requests and 8 YouTube lookups per minute per client). This is not distributed access control. Protect private deployments, set service quotas, restrict key access and check logs before opening to other users. No app-managed audio cache, download route or service worker is included. Providers and browsers control ordinary transport buffering.
- **Code** — Keep existing licenses and [notices](public/notices.txt). The lockfile inventory is in [DEPENDENCIES.md](DEPENDENCIES.md). No commercial rights clearance is implied.

## Verification

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4211
```

The optional integration test uses a separate Python Playwright installation with Chromium. With the preview running, run `python tests/browser.py` from this directory in another terminal. Set CHROME_BIN to an existing Chromium executable if needed. The test intercepts all nonlocal requests, uses generated WAV data and simulates the YouTube player. It never uses a real key.
