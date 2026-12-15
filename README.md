# MahawiPlay tulip development branch

This branch extends the web app and the existing GPL SimpMusic build kit. See [PROGRESS.md](PROGRESS.md) for checks and remaining work. There is no approved APK or public deployment for this branch. The older build-kit guide below is historical.

## Disc player and full-screen lyrics

Select a YouTube result on Home, in Search, in Settings or through TULIP. MahawiPlay checks the song and artist against playable recordings in your library and loaded catalog. If both credits are known and no match is available, the app sends the title and artist to Audius to search for audio. A single match opens the regular audio player with a spinning disc. Check the source under the disc. Titles and artist names can match across different recordings. Choose a version when several match.

Tap **Lyrics only** to hide the disc and **Show disc** to bring it back. Tap a synced line to seek. **Aa** opens timing, size and import controls. Import a permitted LRC file if synced lyrics are missing. In Settings, Reduce motion stops the disc animation.

A YouTube result alone cannot play as audio. If there is no match, use **Search music** or import your own recording. Only **Watch YouTube video** opens the visible online player. Its expanded karaoke view keeps the video visible and has a **Compact** option.

## Quick settings

Select Settings in the navigation bar. Use Daylight mode for high contrast, or switch back to your previous theme. Find shared uploads in Shared music, featured playlists and announcements in Home highlights, and sign-out and access controls in Storage & devices. These shared controls require your private browser session.

Use Settings → AI settings to save the Gemini API key once. The key stays encrypted on the server until removed or replaced. Retain the private .mahawi directory and its encryption key. A browser session expiring does not erase the saved key. Deleting the Codespace or losing the storage or key can make it unrecoverable.

## Windows quick start

1. Download the [feature branch ZIP](https://github.com/ahmedatwork252-glitch/test/archive/refs/heads/feature/mahawi-tulip.zip) and choose **Extract All**. Keep all the files together.
2. Open the extracted folder. If Windows created a second folder with the same name, open it too. Double-click **Start-MahawiPlay.cmd** next to **server.mjs**. You need Node.js 24 or newer. Node 26 is supported.
3. Keep the window open and go to [MahawiPlay on this computer](http://127.0.0.1:8080) if your browser does not open. Choose **Skip** to go straight to Home.
4. Select **Import audio** for private files or **Settings → Shared music** to manage the shared catalog. The launcher opens your private owner link on Windows. If needed, open the link printed in the terminal yourself. Keep it private. Stop the server with Ctrl+C.

The launcher sets a local-only address and ignores the environment YouTube key but supports saved keys. If port 8080 is busy, close the earlier MahawiPlay console or use the manual server with a different PORT. Your server catalog lives under .mahawi in the launch folder. Before switching to a new ZIP, stop the old process and copy that entire private folder to the new location. Never put it in web/ or commit it.

## Try the features

| Where | What to do |
| --- | --- |
| Home | Pick Daily mix, Memories or Appearance. Choose Plum, Petal, Midnight, Mood or Artwork. Toggle home sections. |
| Settings → Playback | Set speed, sequential crossfade or a sleep timer. Swipe across the large cover to skip. The lock screen uses browser Media Session support. |
| Settings → Sound studio | Play a local or studio file first. Enable ten EQ bands, bass boost, dynamic volume leveling and live spectrum. Reload for direct playback if an external stream blocks Web Audio. Gapless mode combines two or more matching, uncompressed local PCM WAVs into one temporary timeline. |
| Library | Create a playlist, then add songs from track options. Drag tracks in Edit playlist or the queue. Alt plus Up or Down works with keyboard focus. |
| Fullscreen lyrics → Aa | Import LRC, adjust timing, size and blur. In Lyrics workshop mark lines while listening. Supply your own permitted line translations and confirm permission for a lyric card. Genuine word timestamps are needed for word highlighting. |
| Mahawi | Try “recommend calm music”, “play [exact song title]” or “find by lyrics [saved phrase]”. The local ranker uses likes, genres, history and catalog metadata. No model download. Voice recognition depends on browser support and may use the browser provider after consent. |
| Memories | Monthly and yearly summaries live in this browser. Every ten minutes grows a tulip. Time capsule appears for catalog songs last heard more than thirty days ago. |
| Settings → Shared music | Upload up to twelve files per batch. Edit tracks, attach artwork, rename artists, update the home announcement and feature playlists containing only your studio tracks. Save metadata and artwork separately. |
| Listen Together | Host a room, share its link or code, then select Play for everyone. Guests can vote, chat, react and suggest studio uploads. Save Our Playlist copies the current ranked list to the local library. Sharing with another device requires HTTPS hosting. |
| Studio track options → Music letter | Copy a link containing your personal note. Anyone with the link can read it. MahawiPlay does not send it automatically. |

## New controls

| Location | What to try |
| --- | --- |
| Home → Appearance | Pick a theme, accent color or artwork-driven palette. Use Settings → Reduce motion to stop animated artwork and stories. |
| Home → For you | Browse automatic genre groups, save them as playlists, discover less familiar artists, or open listening stories. Choose a month or year. The aura color comes from your most-played artists. On this day needs prior-year listening dates on this browser. |
| Song options | Similar songs ranks available catalog recordings by shared metadata. Music diary stores one note and an optional resized photo per recording in this browser. Keep your original photos. |
| Settings → Sound studio | With a studio upload or local file playing, enable the equalizer, try Vocals, Warm, Bass or Clarity and adjust balance. The enabled analyser animates the tulip with audio energy. Vocal enhancement uses EQ, without separating stems. |
| Settings → Playback | Mark A and then B at least half a second later. Change songs to reset. Choose Equal power, Smooth or Linear for sequential fades. Sleep Journey reduces volume during the last minute. A personal Navidrome server can receive a requested maximum bitrate on the next track. No other provider is transcoded. |
| Fullscreen lyrics → Aa | Toggle translations, backing vocals, Arabic transliteration, focus mode and fullscreen. Timed JSON lines can include background set to true with explicit start and end times. The romanization helper cannot guess unwritten vowels. Card export needs permission. |
| Mahawi | Try “Make a calm playlist of 6 songs” and review the actual matches before saving. Voice settings include English, Arabic and Somali where the browser supports them. Voice services may process speech externally after consent. |
| Listen Together | Lock the room to stop new joins. Open Friends & privacy to request or accept a connection. It lasts for the current room. Remember nickname saves only a local label. Names are unverified. Connections receive no history by default. |
| Settings → Shared music | Drop up to 12 files for a batch, or schedule a single song for a local date and time. Reopen the catalog to see newly released songs. The server checks access on every stream and download. Already saved copies remain on devices. Exact duplicate audio bytes are rejected. |
| Settings → Storage & devices → Server & sessions | Review free disk space, uptime, opted-in play counts, recovery snapshot dates and owner devices. The view updates every ten seconds. Revoke other sign-ins by session. |
| Settings → Backup & restore | Use a new long passphrase for the encrypted .mahawi export. It includes library references and diary entries with resized photos. It excludes login data, original songs, server snapshots and lyrics. Use the same passphrase to restore. Existing references must resolve against the current catalog. Diary entries merge by track ID. There is no passphrase reset. |

### Passwordless preview access

For Start-MahawiPlay.cmd, Start-Gemini.cmd and node launch.mjs, open the **private owner link** on your own browser. It works once for 10 minutes. Press Enter in an interactive server terminal to replace it. A configured authenticator still applies. The app clears the fragment from the address bar. Never share the link, terminal or browser profile. Use separate browser profiles if sharing a computer.

The browser stays signed in for 30 days across server restarts on the same address with the same private data folder. Use Sign out to forget this browser or Server & sessions to revoke another. The regular app address grants listener access only on a separate browser. It does not grant access to a private Codespace. Manual server.mjs hosting retains password sign-in.

### Private listening and invitations

Room codes are bearer invitations. Share them privately. Mutual connections can see the bio and up to ten recent studio songs only when the sender explicitly shares them. Stop sharing clears the current room profile and shared history. Disconnect withdraws the relationship. The overlap percentage compares the intersection and union of the two recent studio track sets. It does not predict compatibility. A shared lyric line is visible to everyone in the room, regardless of connections. Only the owner can start broadcasting lines and must confirm permission per song. Updates use polling, so lyric lines can lag by a few seconds.

### Optional owner authenticator

For a manually hosted server, configure OWNER_TOTP_BASE32 with a unique, random, 32-character Base32 secret in your private server environment. Securely enroll that same secret in your authenticator as a time-based SHA-1 code with six digits and 30-second periods. Keep a protected recovery copy. Never enter the seed into the browser login form, send it in chat, or place it in the project. Restart the server, enter the ordinary owner password and the current six-digit code, then verify the status in Server & sessions. Without the environment setting only password login is enabled. Reused codes are rejected within a running server. If the device is lost, rotate the seed and restart the server from the hosting console.

### Android additions

On a configured SimpMusic test build open the tulip → My studio. Use Save offline only on eligible songs. Offline music lists the app-private files and lets you play or delete them. A local copy can outlast a change of permissions. The studio service supplies media artwork when available, Bluetooth skip between saved files and an idle timeout after pausing. Existing SimpMusic widgets and Android Auto declarations are retained. The studio queue is separate from the upstream widget and automotive library. Physical phone and car compatibility have not been verified.

## Manual server startup


Use Node.js 24 or newer in the repository root. The built-in server works without npm installs. First set a unique random owner password of at least 16 characters. Keep it out of Git. On Windows PowerShell 7 run the following.

```powershell
$env:OWNER_PASSWORD = Read-Host "Owner password" -MaskInput
node server.mjs
```

In Bash use the following.

```bash
read -rs -p "Owner password: " OWNER_PASSWORD
export OWNER_PASSWORD
node server.mjs
```

Open http://127.0.0.1:8080 and choose Settings → Connect this browser. With no password configured, login is disabled. Only the server owner can publish music or manage the shared room. There is no registration. Profile also contains playback, language, motion, backup, YouTube and listening options. To feature a playlist, create it on this device and add exclusively studio uploads using the track menus.

## Hosting with no hosting subscription

For development, run one Node process on existing hardware. Local HTTP is bound to loopback. To serve other devices after review, use a reachable machine with persistent storage and a trusted certificate. Set ORIGIN to your exact HTTPS origin without a trailing slash, PORT to the listening port, TLS_CERT to the certificate chain path and TLS_KEY to the private key path. For example, use https://music.example.org:8443 with port 8443 and your own actual hostname. Keep credentials and certificates outside the checkout. Renew the certificate and restart the process as needed. Static Pages hosting alone cannot run the server. No free public hosting, domain, bandwidth or uptime is guaranteed.

All visitors can stream the catalog. Room codes protect participation only. Upload only music licensed for that audience. Limits are 32 MiB per MP3 or PCM WAV, 1 GiB total, 5,000 tracks and 12 upload attempts per minute. Checks inspect headers and file signatures, without a full decode or malware scan. Stop the process before backing up the private .mahawi directory, including catalog.json. The server uses local disk and memory. Restarting ends rooms and owner sessions. One room supports 30 guest sessions for four hours. Guests use unverified names, expire after 45 seconds without polling and may need to press Play. Synchronization is approximate and covers studio uploads only.

The web library is browser-local. The unencrypted export contains playlist, history and like references only. Encrypted exports can also include diary entries. Keep the original recordings and LRC files. Save offline is available on authorized uploads. Delete the saved copy from Library → Local Music → track menu. Turning permission off stops future app downloads. It cannot recall copies already saved or prevent recording a stream. Audius availability depends on the provider. In Settings → YouTube save a separate key restricted to YouTube Data API v3. Expand API key & sharing to test, replace or disconnect it. Testing uses a search request. Sharing is optional and lets anyone who can reach the server use search quota. A manually hosted server can still use YOUTUBE_API_KEY. Saved settings override the environment. Disconnect removes the saved key and disables search. YouTube playback is online only in a visible official embed. No key is needed for local music. The optional metadata bundle still requires the existing dependency review.

### Privacy and recovery

Room names are unverified. Blocks last for the room and use a browser cookie. Clearing cookies or changing devices defeats this kind of block. The room stores its latest 30 messages and reactions in memory. Other visitors cannot administer it. No permanent guest accounts are created.

Play counts are off by default. Settings → Share studio play counts sends a random browser ID and the studio song key while playing. The dashboard reports opted-in browsers, active in the last minute, and playback starts. Counts are approximate, refreshed on dashboard reload and capped at 50,000 distinct browser hashes. They do not measure verified people.

The server keeps up to seven daily snapshots of a nonempty catalog under .mahawi/recovery using hard links on the same filesystem. A deleted track can remain there. These snapshots do not protect against disk loss. Keep an independent private copy. To recover, stop the server, preserve the existing folder, copy a dated snapshot into a new empty .mahawi folder and restart. Check the catalog before retiring the old copy. A snapshot includes audio and catalog information only. Browser settings, local files and analytics are separate.

## Android development

Keep the existing SimpMusic kit. Use JDK 21, Android SDK 37.2, Git and Python 3 on a configured machine. From the repository root with a fresh upstream directory run the following.

```bash
git clone --branch v2.8.0 --depth 1 --recurse-submodules https://github.com/maxrave-dev/SimpMusic.git upstream
python3 apply_patch.py upstream
python3 upgrade8.py upstream
python3 scripts/check_native_tulip.py upstream
cd upstream
bash gradlew :androidApp:assembleDebug :composeApp:jvmTest
```

Use gradlew.bat on Windows. After the provider and license review and a successful debug build, connect a test phone with USB debugging authorized and run `adb install -r PATH_TO_DEBUG_APK` with the actual APK under androidApp/build/outputs/apk/debug. Use a matching signing key for updates. Tap the tulip → Play an audio file. For the studio, use the tulip → My studio and enter your trusted HTTPS origin. Up to 200 public uploads appear. Pick one to stream in the Android foreground service. Open web dashboard and rooms uses the phone browser. The generated kit disables legacy scraper clients. Some original provider-backed screens will be unavailable. Upstream dependencies and other entry points require further review before distribution. Preserve COPYING, attribution and corresponding source.

---

<details>
<summary>Archived version 6 instructions, superseded by the steps above</summary>

# MahawiPlay 6 native Android — build kit

This is **a source customization kit, not an APK**. The environment that prepared it could not clone GitHub or compile Android. The workflow is unrun; failures must be fixed before release. It targets the public SimpMusic v2.8.0 source and retains the native playback and lyrics code rather than the old WebView app.

## Build online (no Android Studio on your PC)

1. Extract this ZIP; it contains `.github/workflows/build.yml`, `apply_patch.py`, and `patches/`.
2. Create an empty GitHub repository named `MahawiPlay-build`. Upload all kit files, preserving folder paths. In the browser you may need to create `.github/workflows/build.yml` using Add file > Create new file and paste its contents, since hidden directories are sometimes skipped by drag-and-drop. Alternatively use GitHub Desktop to commit and push the extracted directory.
3. Open Actions, enable workflows if prompted, choose **Build MahawiPlay Android preview**, click **Run workflow**, and run on your default branch.
4. After a successful run, download the artifact `MahawiPlay-6-preview-and-source`. Extract it; install the APK and retain the corresponding source archive. Debug signing is for testing; do not distribute as a production release. Each hosted runner may generate a new debug key, so subsequent preview updates can require uninstall/reinstall (back up your data).
5. If the job fails, open the failing step and copy the first actual error. The upstream Android SDK/API requirements are new and may not yet be present on hosted runners. Do not assume success from the workflow file alone.

## Build with a configured Android development computer

```
git clone --branch v2.8.0 --recurse-submodules https://github.com/maxrave-dev/SimpMusic.git upstream
python apply_patch.py upstream
cd upstream
./gradlew :androidApp:assembleDebug
```

Windows: use `gradlew.bat :androidApp:assembleDebug`. JDK 21, the upstream-required Android SDK (the reviewed release requests API 37 minor 2), Git and Python are needed. The script deliberately stops if the exact known source anchors do not match. The upstream FOSS default build avoids personal API keys; no Google/RapidAPI/OpenAI secrets are needed for the new local companion and public catalog reads.

## Verify on a phone

- Fresh install: native app launches; choose favorite artists. Verify Arabic artist search and a popular recording list. Close and reopen to see saved choices.
- Native search: try a recording that you have permission to access; verify play/pause/seek and the upstream lyrics view. Test airplane mode with an authorized local/downloaded recording and previously saved lyrics. Do not claim offline lyrics work until checked.
- Tap Mahawi: test a mood reply, check-in toggle, and Bye for now. Drag the tulip. Enable floating permission from the companion menu, return and tap again to start; then stop it from its notification or menu. Protected apps may suppress overlays.
- Verify launcher name/icon, theme, artist handoff and failures when network is off. No external AI or automatic unrestricted conversation is included.

See CHANGES.md for exact scope, limits, license and attribution.

</details>

### Optional Gemini DJ for the web companion
Run one Node process on persistent storage. For a desktop preview double-click Start-MahawiPlay.cmd. In Settings → AI settings enter an unbilled Google AI Studio key, select access, set a daily limit and save. Test saved connection sends one synthetic selection request. Mahawi cannot check Google billing. Never commit keys. Start-Gemini.cmd still supports an environment key for one session. A saved key takes precedence.

For other devices use the same always-on HTTPS origin with ORIGIN, TLS_KEY, TLS_CERT and OWNER_PASSWORD configured as described above. Loopback desktop preview is local only. Each web client sends requests to this one server. Only the server calls Gemini. The Android native player has no DJ settings screen.

- Owner only is the default. Choose paired browsers to create a single-use 10-minute code. On the other browser open Mahawi → Pair browser. A new code or settings save invalidates the previous code. The HttpOnly cookie lasts 30 days. Up to 50 browsers can be paired. Note the browser ID shown on pairing for revocation. Switching away from paired mode retains grants until expiry or revocation.
- Everyone allows anonymous server visitors to consume quota. Off suspends access. Disconnect removes the saved credential, invalidates pairings and disables the service. Remove any environment key separately. Existing requests may finish.
- The daily UTC cap counts attempts across all clients including tests and provider failures. It defaults to 30. There is also a four-request global minute limit and two per guest IP. The counter measures requests through this server only, not Google token usage or charges.
- The server saves the key, pairing hashes and usage in .mahawi/dj.enc using AES-256-GCM. The desktop default generates a random local .mahawi/dj.wrap. Anyone with both files could decrypt it. Protect the directory and disk. On a shared host set MAHAWI_DJ_MASTER to a persistent 64-character random hex secret stored separately before first use. Keep the same master across restarts. Changing or losing it prevents startup. Studio recovery snapshots do not include these files.

Open TULIP on an authorized browser and select Gemini DJ. Ask for a mix and press Play mix or choose a track. Each enabled request sends the prompt and up to 32 taste-ranked song titles, artists, genres and like flags to Google. Use only metadata you can share. Google terms and quota apply. No audio files are sent by the DJ. For mixes Gemini selects indices from the catalog. For conversation Gemini can receive the previous exchange and return short text or a search intent. Song cards come from provider or library results. If unavailable or empty, the app labels local alternatives. Leave unchecked for local controls.

### Private GitHub Codespaces preview
On feature/mahawi-tulip use Node 24 or newer and run `node launch.mjs` from the repository root. Keep the terminal running. In Ports forward 8080 with Private visibility and HTTP as the port protocol. GitHub provides HTTPS on the external URL printed by the launcher. Open it in a new tab while signed in to GitHub. If the port is stale, stop forwarding and forward 8080 again. Run `node web-tests/codespaces.mjs` only with the preview stopped. A stopped Codespace cannot serve the app.

### Discover music with TULIP

Authorized Home screens show popular music from the official YouTube Data API. Tap the region code to change it. The initial region uses the browser locale or US. The server caches one chart in memory for 15 minutes. Artists are inferred from matching titles and channels, Topic or VEVO names where available. This is not an official ranking of performers.

In TULIP select Gemini DJ for conversation and YouTube for music searches. These choices persist on this browser. Use Talk or type “Find [song] by [artist]”, “Who sings it?”, “More by them” or “Top artists”. Music searches go to Google. Matches in your library can be played separately. Videos use the visible online embed only. Voice input and spoken replies depend on browser support and installed voices. Conversation uses the existing shared request cap. Disable the two choices for local suggestions.

### TULIP and song search

Select TULIP to type or speak. The current conversation is shown while the sheet is open. Stop interrupts speech and dismisses pending suggestions. Use the microphone for a new turn. More opens music tools. Settings controls the saved keys.

On Search enter Song and Singer and press Search. A single “title by artist” also works. Submitted song searches include the online YouTube music lookup if enabled on this server. Typing alone does not send a YouTube request. Selecting a YouTube result looks for a playable audio match first. Streaming availability is controlled by the provider.

Lyrics previews use saved lyrics or unambiguous LRCLIB matches when automatic lyrics are enabled. Imported and uploaded tracks use saved lyrics or manual import. For synchronized karaoke on a playable audio track choose Karaoke and provide matching timed lyrics if needed. For optional YouTube video playback the Karaoke panel opens alongside or below the official player. It checks title, artist and playback duration against LRCLIB, highlights lines using the video clock and shows plain lyrics when only text is available. Use Expand, tap a line to seek or adjust Timing in seconds. Import LRC reads a permitted file locally for the current selection only. The original video and vocals stay intact.

### TULIP playback commands

Try “Play [song] by [artist]”, “Watch [song] by [artist]”, “Play audio [song] by [artist]” or “Play [song] by [artist] in karaoke”. Use a unique title and artist to play directly. Choose a result when several versions match. Enable YouTube search in TULIP for video requests.

Videos use the online, visible YouTube embed. Opening a video loads the official YouTube IFrame API script into the page. The application does not request raw YouTube audio. Use the video sheet buttons, its command field or Talk for pause, resume, skip, previous, mute and volume commands. Next and previous use videos from the current results. Browser restrictions may require pressing Play in the embed. The player closes when hidden or offline. Karaoke prefers matching audio and can also follow an online video when YouTube is enabled.

Test command routing with node web-tests/dj.mjs.
