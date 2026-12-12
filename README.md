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
