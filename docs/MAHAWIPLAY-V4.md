# MahawiPlay V4 delivery and setup

The reference UI is implemented as a black floral companion with large pink square eyes, voice and music-recognition states, history, compact controls and an identified-track screen. Flowers are original SVG illustrations, not photographic assets.

## What changed
- Independent MusicBrainz metadata search plus Audius audio search, parallel failure isolation, ListenBrainz community chart fallback and cached results.
- Fuzzy confidence scoring and unwanted-version penalties. Metadata-only results are marked and never streamed.
- Explicit local command grammar (not an LLM). Song titles containing Happy or Sad are treated as music requests, not moods.
- Optional Groq/OpenAI structured model actions, configured failover, recent conversation, selected artists and playback context. Streaming model output is not yet implemented.
- Recognition interface uses real microphone audio and AudD when configured; real matches alone trigger found state.
- Persistent lyrics migrated from localStorage to a separate IndexedDB store, actual player position and offsets retained.
- Additional account-private database tables; cloud sync not wired to clients.

## Owner configuration (not each listener)
1. Create a Supabase project and apply migrations in order. Configure auth and deploy mahawi-ai and mahawi-recognize Edge Functions.
2. Put the public project URL and publishable/anon key into web/cloud-config.js. Never use service role keys in web files.
3. Set GROQ_API_KEY and GROQ_MODEL in Edge Function secrets. Choose a supported JSON-mode model from Groq docs. Alternatively set OPENAI_API_KEY and MAHAWI_AI_MODEL to a compatible chat model. If both are configured, Groq is attempted first unless MAHAWI_AI_PRIMARY=openai. Free plan is quota-limited, not guaranteed unlimited.
4. Set AUDD_API_TOKEN for recognition. The service can charge for use. No audio is uploaded before explicit user permission.
5. Sign in and opt into online AI in settings. Test each configured service before use.
6. Use Profile > System status to test public metadata/lyrics services. Browser capability availability does not establish microphone or TTS success.

## Integration choices and limitations
MusicBrainz and ListenBrainz are metadata/statistics services, not audio licenses. Apple Search API promotional previews are not suitable for unrestricted on-demand entertainment; no preview scraping or DRM bypass added. Navidrome requires a separately configured personal server; not required for web. Groq/OpenAI use documented HTTP JSON APIs, avoiding local Ollama and heavy browser model downloads. LRCLIB search indexes track metadata, not arbitrary lyric text; arbitrary global lyric fragment search remains unimplemented. Audile/SongRec were reviewed in V3; their source does not provide a worldwide fingerprint database. AudD uses a configured authorized service. Native Web Speech and Android TTS availability vary, especially Somali.

## Test limits
Automated tests cover explicit command parsing, fuzzy confidence with test fixtures, metadata-only exclusion, LRC timing, and browser interactions with a local generated WAV. They are not production streaming, LLM or fingerprint matches. Actual 20 conversational requests cannot be validated without configured model credentials. Audius previously returned HTTP 403 in CI. Full licensed streaming, provider deployment, model streaming, complete recommendation engine, cross-device synchronization and V4 native visual parity remain incomplete.

- Web: https://ahmedatwork252-glitch.github.io/test/
- Backup: backup-before-v4
- Android: last successful native V3 build is run 49078984699; V4 native parity not claimed.
