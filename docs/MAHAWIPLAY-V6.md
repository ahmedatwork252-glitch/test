# MahawiPlay V6 — Delivery report

## Scope
The existing MahawiPlay web and Android patch project is preserved. Backup: backup-before-v6.
V6 disables active general conversation and automatic spoken greetings. Legacy code and user data are retained.

## Evidence
- Web run 49082613632: JavaScript checks, source-timed lyrics and identity unit tests, real Chromium local audio and offline regression passed; deployment succeeded. The live Audius check failed with HTTP 403 (non-blocking probe).
- Web screenshot artifact 16663270331 contains desktop/mobile/companion captures from that run.
- Latest web run 49082752191: additional licensed-photo acquisition, CSS and offline-cache changes; final outcome must be checked in Actions.
- Native run 49082649799: database migrations and previous room authorization tests passed; native compile not verified at report creation.

## Provider and architecture decisions
Audius: read and stream API; observed live 403. No access-control bypass. Public key/authorized backend may be needed after owner investigates access.
MusicBrainz: independent metadata only; never treated as audio. ListenBrainz: community metadata and ranking. LRCLIB: metadata-matched line lyrics; no fabricated word timing.
AudD: existing authenticated backend adapter, requires configured Supabase and AUDD_API_TOKEN; no physical recognition verified.
SongRec: unofficial Linux Shazam client, not a stable authorized hosted service. Audile demonstrates a multi-provider Android approach. audfprint and Dejavu require an indexed reference collection; Chromaprint targets near-identical audio, not a supplied worldwide microphone recognition catalog.
WhisperX, whisper-timestamped and stable-ts were reviewed as possible alignment/transcription tools; no vocal alignment service deployed. AMLL TTML format informed basic format support; its AGPL code was not imported.
V6 provider manager isolates failing requests, deduplicates by supplied identifiers and preserves metadata/playability distinction. It does not establish an authorized worldwide full-playback fallback.

## Word timing
Enhanced LRC inline marks, basic absolute-time TTML, and imported JSON timing are parsed. Actual audio currentTime drives per-word white fill and line lookup, including seeking and offline imported data. No equally distributed words. Line-only fallback remains line-only. Full TTML variants, RTL progressive fill, automatic forced alignment and native word timing need further work.

## Rooms
Existing room RPCs and private authorization are connected to a polling web client. New migration adds member-only messages/reactions/dedications and host end action. Shared playback requires catalog mapping and every member's playable source. Server clock estimate and revision checks are not proof of real measured device drift. Shared queue editor, live messaging subscriptions, host-disconnect election, QR, voting, detailed couple statistics and two-device testing remain incomplete.

## Owner setup
Apply migrations to a Supabase project; set public project URL and publishable key in web/cloud-config.js. Deploy recognition function and configure AUDD_API_TOKEN server-side. Do not publish secrets. Import authorized shared catalog recordings with canonical mappings. Cloud conversation is not needed in V6.
The physical microphone diagnostic can work locally without credentials. No physical device access was available here.

## Artwork and native
Build fetches two Commons photos only if their license metadata and file host/type pass verification; records author/license/source and uses edge-photo masks. If unavailable, leaves clean dark space. Not a full transparent layered set or realistic bloom animation. Native companion removes chatbot and uses a local MediaRecorder diagnostic. Android parity, device testing and native recognition/lyrics/room implementation incomplete.

## Performance
Bounded provider timeouts and retry, cancellation, active-line word updates, no lyric animation work when hidden/paused, local cache. No measured 60fps or battery benchmark. No production release claim.
