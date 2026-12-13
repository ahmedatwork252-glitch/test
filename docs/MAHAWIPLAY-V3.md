# MahawiPlay V3 — Premium Hybrid

## Delivered source
The web client includes an original SVG/CSS facial state machine (not a Rive asset), edge tulip and rose illustrations, timed wake-up, blinking, wink, native browser TTS and speech recognition, interrupt controls, voice preferences, local conversation history and optional cloud model replies. The music-reactive face samples the bass envelope from the playing media stream where the browser exposes captureStream and permits analysis. It never routes or alters the music stream. Voice mouth motion follows synthesis events and is approximate, not phoneme-accurate lip sync.

The Android update uses Canvas, TextToSpeech and SpeechRecognizer, with a separate full-screen dialog, microphone permission, wake-up and basic preferences. Android still uses the upstream music player, lyrics and navigation; the complete cross-platform visual redesign has not been implemented.

## Music recognition
Audile's provider architecture and SongRec's client-side fingerprint approach were reviewed. The browser uses a server-side AudD adapter rather than embedding an unofficial Shazam client or desktop Rust GUI. No fake recognition is returned. Recognition and conversation use separate microphone modes, require permission, and microphone capture stops before submitting the ten-second clip. The service stores recognized metadata locally, not the microphone recording.

To enable:
1. Apply the existing Supabase migrations, including the AI quota migration.
2. Deploy the mahawi-recognize edge function and set AUDD_API_TOKEN as a server secret. AudD may charge for requests.
3. Deploy mahawi-ai and configure its model and provider secret if desired.
4. Fill only the public Supabase URL and publishable key in web/cloud-config.js. Never commit service-role, AudD or model secrets.
5. Sign in. Test a known permitted recording, a no-match, denial, cancellation and microphone release. Verify provider terms and data retention.

## Lyrics
The web module uses LRCLIB metadata matching (title, artist, album where known, duration within two seconds) and actual playback position. It parses LRC multiple timestamps and offset metadata, supports manual offset, fullscreen, karaoke, font sizes, tap-to-seek, plain lyrics fallback and persistent local imports. Online results are transient until the user confirms permission to save. Imported local audio with unknown metadata requires LRC import. Authorized remote downloads with automatic paired lyrics are not implemented in this web release.

## References reviewed
- https://github.com/rive-app/rive-android
- https://github.com/AudileTeam/Audile
- https://github.com/marin-m/SongRec
- https://docs.audd.io/
- https://lrclib.net/docs

## Verification limits
The browser smoke test uses a generated local WAV solely for QA, never as catalog content. It checks actual local playback, controls, imported LRC, offsets, fullscreen, playlist persistence, mobile layout, wake-up text, preferences and the disabled/unconfigured recognition state. A passing test does not prove audible TTS, microphone speech recognition, live AudD recognition, remote playback or beat analysis on a physical device. The Audius live health probe is independent and may fail even when local tests pass. Android compilation is not device testing. Listen Together/Just Us and full native navigation parity remain incomplete.

Web deploys automatically to https://ahmedatwork252-glitch.github.io/test/ after successful browser tests.
