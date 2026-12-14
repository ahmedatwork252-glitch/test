# MahawiPlay dependency license report
Review date: 2026-12-13. Status: **initial audit; release clearance incomplete**.

## Binding policy
Prefer MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause and ISC. No required commercial licensing fees, royalties, subscriptions or personal developer credentials. Every new dependency and exact transitive version requires recorded license evidence and approval before integration. Unknown, copyleft, source-available, custom, commercial, noncommercial and patent-sensitive components require explicit compatibility review. No silent exceptions, no notice removal. Free source does not license music, lyrics, imagery, model weights or hosted services. No claims of legal clearance without evidence. Existing copyright grants remain unchanged.

## Current source findings
The actual build clones SimpMusic v2.8.0 with GPL-3.0 core submodule. Repository COPYING contains GPL v3. Existing web files including lyrics-ui-v8.js, fingerprint-v7.js and catalog-v4.js explicitly say GPL-3.0-or-later. Proprietary distribution of the combined legacy native app is blocked. Existing GPL rights cannot be withdrawn; separately licensed future original code requires verified ownership/provenance. Retain upstream notices, mark modifications, include complete corresponding source and build scripts for each distributed binary, and satisfy GPL sections 4–6. The existing source archive is useful but completeness is not proven. Android upstream excludes several META-INF notice/license files: collect equivalent complete notices in distributed assets before release. Do not assume compliance just because compilation succeeds.

## Initial inventory
- **SimpMusic v2.8.0** — GPL-3.0-only; legacy-copyleft. Retain full corresponding source and notices; no proprietary binary. https://github.com/maxrave-dev/SimpMusic/tree/v2.8.0
- **SimpMusic core submodule commit unresolved** — GPL-3.0-only; legacy-copyleft. Resolve exact submodule commit and license in CI. https://github.com/maxrave-dev/core
- **NewPipeExtractor v0.26.1** — GPL-3.0-or-later; legacy-copyleft. Exact tagged license and provider terms still to review. https://github.com/TeamNewPipe/NewPipeExtractor
- **BravePipeExtractor 405cae1209** — NOASSERTION; blocked. Fork provenance and exact license unresolved. https://github.com/maxrave-dev/BravePipeExtractor
- **PipePipeExtractor 78e6f0d162** — NOASSERTION; blocked. Fork provenance and exact license unresolved. https://github.com/maxrave-dev/PipePipeExtractor
- **ffmpeg-kit-audio 6.0.1** — NOASSERTION; blocked. Custom binary; upstream LGPL/GPL variants, actual flags, codecs, source and patent rights unknown. https://github.com/arthenica/ffmpeg-kit/wiki/License
- **music-metadata 12.3.5** — MIT; candidate-permissive. Direct upstream MIT verified; exact installed manifest, license text and transitive review required. https://github.com/Borewit/music-metadata
- **esbuild 0.25.12** — MIT; candidate-permissive. Build-only; verify exact npm artifact and binary platform dependencies. https://github.com/evanw/esbuild
- **playwright 1.56.1** — Apache-2.0; candidate-permissive. CI-only; browser binaries and OS packages separate. https://github.com/microsoft/playwright
- **WhisperX not pinned or installed** — BSD-2-Clause; optional-blocked. Code only; model weights and all transitive packages not reviewed. No hosted deployment. https://github.com/m-bain/whisperX
- **Google Cast 23.0.0** — NOASSERTION; blocked. SDK distribution/terms and binary dependencies need review. https://developers.google.com/cast
- **Conveyor 2.0** — NOASSERTION; blocked. Build/packaging terms and commercial pricing need review; not approved for proprietary builds. https://conveyor.hydraulic.dev/
- **Mahawi web original modules current source** — GPL-3.0-or-later; legacy-copyleft. Explicit GPL headers exist; verify authorship and rights before any relicensing. https://github.com/ahmedatwork252-glitch/test
- **Pink tulip 2025.jpg build fetched** — CC0-1.0; asset-conditional. Check license and provenance at build; hash file. https://commons.wikimedia.org/wiki/File:Pink_tulip_2025.jpg
- **Pink Rose Closeup With Black Background.jpg build fetched** — CC-BY-4.0; asset-conditional. Credit author, source, license and adaptations. https://commons.wikimedia.org/wiki/File:Pink_Rose_Closeup_With_Black_Background.jpg
- **System fonts / Inter fallback platform** — NOASSERTION; asset-review. No web font download declared in inspected HTML/CSS; system fonts are not bundled by that CSS. Native fonts not audited. https://github.com/rsms/inter
- **Original SVG icons and floral vector current source** — NOASSERTION; asset-review. Provenance review; no Spotify asset imports approved. https://github.com/ahmedatwork252-glitch/test

The checked upstream version catalog contains 167 library/plugin declarations (including managed versions and build tools). All are enumerated in SOFTWARE_BILL_OF_MATERIALS.json with unresolved status. This is not a resolved SBOM. Key families: AndroidX/Media3, Jetpack Compose/Kotlin, Ktor, Coil, Room/SQLite, Koin, OkHttp, Gson, QuickJS, Skiko/JNA, romanization dictionaries, Sentry, Google Cast, extractor forks, FFmpeg, Conveyor. Exact resolved artifact and bundled native binary licenses, source files, fonts, dictionaries, iOS/desktop runtime and build plugins remain to be reviewed. GPL-licensed extractor code cannot be incorporated into proprietary native code. Custom FFmpeg build flags and codec/patent rights are unknown. Upstream Google SDK/Conveyor terms must be checked separately. Do not infer licenses from Maven group names.

## Release paths
1. Keep legacy GPL preview separately identified. New binary distribution is blocked pending full source/notice review. Existing published artifacts are unchanged, and should be reviewed before further redistribution.
2. For proprietary distribution use an independent native implementation with original UI, AndroidX Media3 and verified permissive dependencies; no copying SimpMusic or its core/extractors. Replace restricted provider integrations with authorized interfaces. Original custom lyrics renderer can be independently implemented with genuine timestamps and platform drawing/DOM APIs; existing GPL-marked web code needs rights review before reuse in proprietary distribution. No AMLL/Spotify source, fonts, icons or assets copied into proprietary code. Keep provenance records and separate repository/build boundary. Do not claim replacement is complete.
3. Audit software, content, service contracts and patents separately; review before monetization. A qualified licensing lawyer should review intended distribution.

## Automated checks
The CI scanner inventories actual installed npm packages, their declared licenses, full notice texts and exact versions; unknown and unapproved entries fail the policy gate. It scans Gradle resolved debug runtime report and asset filenames, POM and archive notices when available, and records unresolved components. Native audit is incomplete until all target configurations, binaries, assets and notices are verified. The machine cannot determine copyright ownership or legal compatibility. Review file starts with no approvals; do not bypass a red gate. No branch-protection configuration is claimed.

## Primary references
- https://www.gnu.org/licenses/gpl-3.0.html
- https://github.com/maxrave-dev/SimpMusic/tree/v2.8.0
- https://github.com/maxrave-dev/core
- https://github.com/arthenica/ffmpeg-kit/wiki/License
- https://musicbrainz.org/doc/About/Data_License
- https://musicbrainz.org/doc/MusicBrainz_API
- https://lrclib.net/docs
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

## Observed CI results
Run [49116584919](https://github.com/ahmedatwork252-glitch/test/actions/runs/49116584919) passed all 3 policy unit tests, resolved and installed npm packages without lifecycle scripts, collected evidence, and correctly rejected distribution. 18 installed package roots observed on Linux: 15 MIT, 2 Apache-2.0, 1 BSD-3-Clause. Two lacked full license/notice files in their installed package directories: @esbuild/linux-x64 and @tokenizer/token. Missing files are evidence gaps, not proof of infringement. All 18 exact approvals remain pending. [Evidence artifact](https://github.com/ahmedatwork252-glitch/test/actions/runs/49116584919/artifacts/16677550313) contains inventory, available full notices and resolved lockfile. No new dependency was integrated in this policy change. The root package.json centralizes existing versions; CI generates a lockfile when absent and exports it, but a reviewed lockfile is not yet committed. Subsequent builds require exact-version/evidence/notice approvals. Native full artifact audit is not complete; current native scanner intentionally blocks even if its partial manifest has no additional findings. Windows distribution explicitly blocked until separate review. The web preview gate is also closed pending review; existing deployed preview remains unchanged. GitHub branch-protection rules and all platform-specific optional packages have not been verified.

- @borewit/text-codec 0.2.3 — MIT (declared); exact version/evidence/notice hash not approved
- @esbuild/linux-x64 0.25.12 — MIT (declared); missing full license/notice evidence; exact version/evidence/notice hash not approved
- @tokenizer/inflate 0.6.1 — MIT (declared); exact version/evidence/notice hash not approved
- @tokenizer/token 0.3.0 — MIT (declared); missing full license/notice evidence; exact version/evidence/notice hash not approved
- content-type 3.1.1 — MIT (declared); exact version/evidence/notice hash not approved
- debug 4.4.3 — MIT (declared); exact version/evidence/notice hash not approved
- esbuild 0.25.12 — MIT (declared); exact version/evidence/notice hash not approved
- file-type 22.3.0 — MIT (declared); exact version/evidence/notice hash not approved
- ieee754 1.2.1 — BSD-3-Clause (declared); exact version/evidence/notice hash not approved
- media-typer 2.0.0 — MIT (declared); exact version/evidence/notice hash not approved
- ms 2.1.3 — MIT (declared); exact version/evidence/notice hash not approved
- music-metadata 12.3.5 — MIT (declared); exact version/evidence/notice hash not approved
- playwright 1.56.1 — Apache-2.0 (declared); exact version/evidence/notice hash not approved
- playwright-core 1.56.1 — Apache-2.0 (declared); exact version/evidence/notice hash not approved
- strtok3 10.9.0 — MIT (declared); exact version/evidence/notice hash not approved
- token-types 6.2.0 — MIT (declared); exact version/evidence/notice hash not approved
- uint8array-extras 1.6.0 — MIT (declared); exact version/evidence/notice hash not approved
- win-guid 0.2.1 — MIT (declared); exact version/evidence/notice hash not approved


## Tulip preview update

The [follow-up inventory](https://github.com/ahmedatwork252-glitch/test/actions/runs/49131112040) includes two supplemental MIT notices under licensing/notices. Their recorded upstream file identifiers and package manifests match the pinned versions. The audit accepts the supplemental text only when the installed notice is absent, the exact package and MIT identifier match and the file checksum agrees. It still applies the independent exact-version review. All 18 Linux npm entries remain unapproved. Neither this evidence nor a passing compilation authorizes distribution.

No added runtime dependency, remote language model or weights are required by the tulip preview. The local web launcher uses Node built-ins and browser APIs. The two-profile test uses the runner's Chrome installation. Native additions use the existing Android platform and SimpMusic toolchain. Upstream native dependencies, third-party media, proprietary SDKs and distribution rights still require review.
