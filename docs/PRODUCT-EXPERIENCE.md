# Product experience update (V4.1)

This update refines the existing web client rather than replacing its native player architecture or pretending the cloud services are connected.

## Implemented in source
- Safe paused playback restoration (track, queue, position, volume, shuffle and repeat).
- Five-step skippable onboarding; language and genre preferences; existing artist choices.
- Home filters, recent listening, derived collections, catalog-only labels, loading placeholders and offline recovery.
- Debounced search, top result, scroll positions and browser navigation.
- Glass mobile navigation, persistent mini-player progress, artwork ambience, touch player gestures and desktop shortcuts.
- Library filtering, sorting and playlist rename/remove/undo.
- Lyrics manual scrolling override and return action.
- Additional companion eye states, less repetitive greetings and speech audio ducking.
- Local preference and history controls.

## Testing
GitHub Actions run 49081337683 includes browser tests for imported audio, paused state restoration, volume, LRC persistence, offline reload, playlist persistence, navigation, companion and unconfigured recognition handling. It also attempts to capture mobile, desktop and companion screenshots. Check the actual run for the final outcome; fixtures do not prove remote streaming.

## Known limits
No new cloud project or private credentials were supplied. Real LLM conversation, global audio fingerprint matches, full licensed streaming and multi-device room playback require configured services. The Audius probe previously returned 403. Podcasts are explicitly unavailable, not simulated. Artist artwork depends on provider data. Personalized mixes use simple local ranking and metadata filters, not a trained recommendation model. Native Android V4.1 parity, full artist discographies, device selection, collaborative playlists, Just Us, realistic photographic flower artwork and physical speech/microphone verification remain unfinished.

See MAHAWIPLAY-V4.md for owner configuration. The restoration branch is backup-before-product-experience.
