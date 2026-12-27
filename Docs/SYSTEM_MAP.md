# System Map

## Runtime architecture

### Gameplay source

Primary source:
- `MechanicsLab/SevereWeather_Warning.html`

Responsibilities:
- Three.js world rendering
- storm controls and abilities
- destruction, scoring, combo, districts, objectives, UI, audio routing, and QA hooks

Loads from beside it:
- `assets/models/*.glb`, `assets/art/*.webp`, `assets/audio/*`

Current risk:
- The file is large, and most of it runs in one scope. Navigate by the `[SW:...]` tags. The patch scripts that used to rewrite it are gone.

### Web build

Primary script:
- `scripts/build-web.mjs` (`pnpm run build`)

Output:
- `www/index.html`, with `www/assets/models`, `www/assets/art`, `www/audio`, `www/fonts` and `www/modern`

### One-page play version

Primary script:
- `scripts/build-playtest.mjs` (`pnpm run build:playtest`), which packs `www/` into one file. It opens on the game's own start screen, in Lincoln. `playtests/preview-deck.html` is the art viewer: add `#look` to the address

Output:
- `qa-artifacts/playtest/index.html`

Check:
- `scripts/qa-lincoln-play-page.mjs`, run by `.github/workflows/lincoln-play-page.yml`
- `scripts/qa-counties.mjs`, run by hand after changing a county

### Audio generation

Scripts:
- `assets/sounds/` (the recordings, and `sources.json` with who made them)
- `scripts/generate-storm-audio.mjs`
- `scripts/append-rampage-music.mjs`

Output:
- `assets/audio/storm-feel-sprite.wav`
- `assets/audio/storm-feel-manifest.json`
- `assets/audio/LICENSE.md`

Current packaged contract:
- 44 clips
- 15 pinned recorded sources
- 3 music clips
- fully offline runtime playback

### Android packaging

Technology:
- Capacitor Android wrapper

Important files:
- `capacitor.config.json`
- `android/app/build.gradle`
- `.github/workflows/android-debug.yml`

Current problem:
- The legacy debug application and signed QA application can coexist as two icons because they have different application IDs.
- Signed QA continuity itself is proven: QA-5 updated QA-3 in place on the Galaxy S26 Ultra.

### The play page

URL:
- `https://lybyerc-lab.github.io/Severe-Warning/blue-creek/`

Published by:
- `.github/workflows/qa-pages-playtest.yml` on `main`. It pins one commit of `playtest/lincoln-ef5` and its checksum, and compares the published page with it byte for byte.

Purpose:
- Fast phone testing without APK installation. Publishing is the owner's call every time.

### Branches

`AGENTS.md` holds the list, so it is kept in one place.

### V5 campaign layer

> History from August 2026: these patches were folded into the game file.

Primary patch:
- `scripts/apply-v500-campaign-patch.mjs`
- `scripts/apply-v500-realtime-clock-fix.mjs`
- `scripts/apply-v500-world-tour-patch.mjs`
- `scripts/apply-v500-mobile-layout-fix.mjs`
- `scripts/apply-v500-cow-signature-patch.mjs`

Verification:
- `scripts/verify-v500-campaign.mjs`
- `scripts/qa-v500-world-tour.mjs`

Responsibilities:
- Heartland stop definitions
- weather-map selection and locked-state presentation
- persistent unlock, star, best-score, and run-count state
- per-stop broadcast identity, district identity, spawn, palette, score target, and score modifier
- next-stop results flow
- monotonic real-time warning countdown independent of capped simulation delta
- four road-safe terrain profiles and ground palettes
- regional scenery, animation, landmark, challenge, media, and crowd-density contracts
- four-stop mobile-landscape runtime sweep with screenshot and machine-readable report
- persistent Cow 17 career state in the separate `severe_weather_bovine_v1` schema
- frame-rate-independent safe cattle flight, Cow-Cam, Moo Brew broadcast comedy, and results telemetry

Scratch builds may set `SEVERE_WEATHER_SOURCE_PATH` and `SEVERE_WEATHER_WWW_DIR`; every patch stage must honor the isolated source path so QA never mutates the checked-in base HTML.

## Verification ladder

1. Source committed
2. Syntax and deterministic patch checks pass
3. Browser package verifies
4. GitHub Pages deploys
5. Browser QA passes
6. Android APK builds and checksum verifies
7. Galaxy S26 Ultra physical test passes
8. Acceptance evidence recorded
9. PR merged

## Near-term architecture work

- Add Audio Lab and event logging.
- Add stable anchors to high-risk subsystems.
- Replace exact large-block matching with anchor-bounded replacement where possible.
- Add persistent QA signing and automatic version codes.
- Split full-audio generation from fast gameplay builds.
- Gradually extract large subsystems from the monolithic HTML after behavior is protected by QA checks.
