# MahawiPlay tulip development branch

This branch extends the web app and the existing GPL SimpMusic build kit. See [PROGRESS.md](PROGRESS.md) for checks and remaining work. There is no approved APK or public deployment for this branch. The older build-kit guide below is historical.

## Run on your computer

Use Node.js 24 in the repository root. The built-in server works without npm installs. First set a unique random owner password of at least 16 characters. Keep it out of Git. On Windows PowerShell 7 run the following.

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

Open http://127.0.0.1:8080 and choose Profile → Owner dashboard. With no password configured, login is disabled. Only the server owner can publish music or manage the shared room. There is no registration. Profile also contains playback, language, motion, backup, YouTube and listening options. To feature a playlist, create it on this device and add exclusively studio uploads using the track menus.

## Hosting with no hosting subscription

For development, run one Node process on existing hardware. Local HTTP is bound to loopback. To serve other devices after review, use a reachable machine with persistent storage and a trusted certificate. Set ORIGIN to your exact HTTPS origin without a trailing slash, PORT to the listening port, TLS_CERT to the certificate chain path and TLS_KEY to the private key path. For example, use https://music.example.org:8443 with port 8443 and your own actual hostname. Keep credentials and certificates outside the checkout. Renew the certificate and restart the process as needed. Static Pages hosting alone cannot run the server. No free public hosting, domain, bandwidth or uptime is guaranteed.

All visitors can stream the catalog. Room codes protect participation only. Upload only music licensed for that audience. Limits are 32 MiB per MP3 or PCM WAV, 1 GiB total and 12 upload attempts per minute. Checks inspect headers and file signatures, without a full decode or malware scan. Stop the process before backing up the private .mahawi directory, including catalog.json. The server uses local disk and memory. Restarting ends rooms and owner sessions. One room supports 30 guest sessions for four hours. Guests use unverified names, expire after 30 seconds without polling and may need to press Play. Synchronization is approximate and covers studio uploads only.

The web library is browser-local. Backup exports playlist, history and like references only. Keep the original recordings and LRC files. Save offline is available on authorized uploads. Delete the saved copy from Library → Local Music → track menu. Turning permission off stops future app downloads. It cannot recall copies already saved or prevent recording a stream. Audius availability depends on the provider. Set YOUTUBE_API_KEY only in the server environment if you have an authorized key. Without it, YouTube search stays unavailable. No key is needed for local music. The optional metadata bundle still requires the existing dependency review.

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

Use gradlew.bat on Windows. After the provider and license review and a successful debug build, connect a test phone with USB debugging authorized and run `adb install -r PATH_TO_DEBUG_APK` with the actual APK under androidApp/build/outputs/apk/debug. Use a matching signing key for updates. Tap the tulip → Play an audio file. This is a single-file playback service within SimpMusic. Other upstream screens still contain incompatible YouTube paths. Keep distribution blocked until these are resolved. Preserve COPYING, attribution and corresponding source.

---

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
