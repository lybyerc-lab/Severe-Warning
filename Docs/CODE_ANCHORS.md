# Stable Code Anchors

Use these labels to make high-risk subsystems easy to find and replace safely.

## Format

Start marker:

```js
// ============================================================================
// [SW:AUDIO:ENGINE]
// Purpose: Own Web Audio initialization, buses, voices, and lifecycle.
// Invariants:
// - Runtime playback remains offline.
// - News ducking may reduce volume but never permanently mute a bus.
// ============================================================================
```

End marker:

```js
// [SW:AUDIO:ENGINE:END]
```

## Approved subsystem anchors

### Audio

- `[SW:AUDIO:ENGINE]`
- `[SW:AUDIO:MUSIC]`
- `[SW:AUDIO:AMBIENCE]`
- `[SW:AUDIO:MATERIAL_ROUTING]`
- `[SW:AUDIO:EVENT_LOG]`
- `[SW:AUDIO:QA_PANEL]`
- `[SW:AUDIO:STORM_BEDS]` — the layers behind each storm; `ABILITY_SOUNDS` beside it is the buttons
- `[SW:AUDIO:RIDE_ORGAN]` — plays the fairground waltz at the speed and side it is told to

### Gameplay

- `[SW:CAMPAIGN:HEARTLAND]`
- `[SW:GAMEPLAY:STORM_CONTROL]`
- `[SW:GAMEPLAY:ABILITIES]`
- `[SW:GAMEPLAY:DISTRICT_PROGRESSION]`
- `[SW:GAMEPLAY:RUN_CLOCK]`
- `[SW:GAMEPLAY:COMBO]`
- `[SW:GAMEPLAY:SCORING]`
- `[SW:GAMEPLAY:OBJECTIVES]`
- `[SW:GAMEPLAY:SIZE_LOCKS]` — what a small storm cannot break yet, and the tags that say so
- `[SW:GAMEPLAY:TOWN_STRENGTH]` — every county holds the same amount of wrecking; the rule is `src/gameplay/run/town-strength.ts`
- `[SW:GAMEPLAY:ROLLING]` — trains, balloons, cable cars and whatever else goes past, and how each of them is wrecked
- `[SW:GAMEPLAY:STORM_PICKS]` — the choice of three headlines as the storm grows, and what each one does; its screen is `[SW:UI:STORM_PICKS]`
- `[SW:GAMEPLAY:SETTING_RECORDS]` — a best score for each UPGRADES setting, in every county and for every storm
- `[SW:GAMEPLAY:OVERTIME]` — a clean sweep, what it pays, and the contractors who turn up afterwards
- `[SW:PERF:HUD]` — why the HUD never reads `innerText` or `window.innerHeight`
- `[SW:PRESS:DESK]` — the notes and photographs a run keeps for the evening paper

### UI

- `[SW:UI:HUD]` — the round's TV graphics: score bug, news line, radar, combo tag, action buttons, inflow ring
- `[SW:UI:BULLETIN]` — "This just in", shown once after an update; how to write one is `Docs/STATION_NEWS.md`
- `[SW:UI:EXTRA]` — the newspaper clipping printed when the storm grows a size
- `[SW:UI:GROWTH]` — the meter from this size to the next
- `[SW:UI:RADAR]` — the scope, its marks and its key
- `[SW:UI:RAMPAGE_FEEDBACK]`
- `[SW:UI:QA_PANEL]`
- `[SW:UI:RESULTS]`
- `[SW:UI:PAPERS]` — the sheet both newspapers are set on; `pressFit` picks the type size
- `[SW:UI:NEWSPAPER_PRESENTATION_V1]` — every headline, story and caption in the game
- `[SW:UI:START]` — the start screen's folded paper and storm card
- `[SW:UI:STORM_PICKER]` — three posters, written from `STORM_PICKS`
- `[SW:UI:WEATHER_MAP]` — the ten counties as the paper's weather page
- `[SW:UI:ORIENTATION_LOCK]` — landscape lock and the portrait stand-by gate

### World

- `[SW:WORLD:CAMPAIGN_IDENTITY]`
- `[SW:WORLD:TREE_RESPONSE]`
- `[SW:WORLD:DESTRUCTION]`
- `[SW:WORLD:MEDIA]`
- `[SW:STORM:LOOKS]` — what each Moo-Lah storm look does to the funnel, dust, debris and light
- `[SW:STORM:FORMS]` — the supercell and the derecho: the cloud renderer, both shapes and their six buttons
- `[SW:WORLD:ANIMALS]`
- `[SW:WORLD:BOVINE_SIGNATURE]`
- `[SW:COWS:SHAPE]` — the cow herself: generated mesh parts, painted sheets, which cow wears what (`sculpt-cow.py`)
- `[SW:COWS:HERD]` — cows on the ground: grazing, strolling, panicking in small circles
- `[SW:COWS:FLYING]` — flying cows: joints, poses by cow, Cow 17's cape, landings
- `[SW:WORLD:POWER_GRID]`
- `[SW:WORLD:TAKE_DOWN]` — gives the old county's shapes back when a new run is built

### Art counties

All of these are described in `Docs/COUNTY_ART_KIT.md`.

- `[SW:COUNTY:SWITCH]` — `COUNTY_KITS`, `ctyNow()`, `artOn()`
- `[SW:COUNTY:SHARED]`, `[SW:COUNTY:DRESS]`, `[SW:COUNTY:SEA]` — what every one of them is built from
- `[SW:COUNTY:PRAIRIE]`, `[SW:COUNTY:GRAIN]`, `[SW:COUNTY:FAIR]` — the Heartland
- `[SW:COUNTY:BAYOU]`, `[SW:COUNTY:KEY]`, `[SW:COUNTY:PORT]` — the coast
- `[SW:COUNTY:TALL]` — towers: the hole around the storm, the lean, the lit windows, the shadows, the fall
- `[SW:COUNTY:SKYLINE]` — Skyline Plaza
- `[SW:RIDES]` — fairground rides: passengers, moving parts, umbrellas, which ride has the organ
- `[SW:VISUAL:SHRED]` — how the wind eats a building away, scrap by scrap
- `[SW:VISUAL:BREAKUP]` — how things come apart into their own pieces, and what else each landmark and roadside stop does

### Lincoln County

All of these are described in `Docs/LINCOLN_ART_KIT.md`.

- `[SW:LINCOLN:LIGHT]`, `[SW:LINCOLN:OPENING_SET]`, `[SW:LINCOLN:KIT]`
- `[SW:LINCOLN:BIG_STORES]`, `[SW:LINCOLN:HART_FARM]`, `[SW:LINCOLN:BUILDINGS]`
- `[SW:LINCOLN:VEHICLES]`, `[SW:LINCOLN:LETTERING]`, `[SW:LINCOLN:PROPS]`, `[SW:LINCOLN:STREET_LIFE]`
- `[SW:LINCOLN:GROUND]`, `[SW:LINCOLN:CREEK]`, `[SW:LINCOLN:LANDSCAPE]`, `[SW:LINCOLN:MAP_EDGE]`
- `[SW:LINCOLN:STORM_POWERS]`, `[SW:LINCOLN:LANDING_PADS]`, `[SW:LINCOLN:FLIGHT_17]`, `[SW:LINCOLN:MOO_BREW_COMBO]`
- `[SW:LINCOLN:LIFECYCLE]`

### Build and runtime

- `[SW:BUILD:PACKED]` — how the one-page play version hands the game its files
- `[SW:BUILD:ART]` — pictures copied by the build
- `[SW:BUILD:STORM_SOUNDS]` — recordings in, one sound file out (`scripts/generate-storm-audio.mjs`)
- `[SW:BUILD:IDENTITY]`
- `[SW:BUILD:AUDIO_MANIFEST]`
- `[SW:RUNTIME:LIFECYCLE]`
- `[SW:RUNTIME:CLEANUP]`

## Approved design-law anchors

- `[SW:LAW:PLAYER-IS-STORM]`
- `[SW:LAW:DISTRICTS-FORWARD-ONLY]`
- `[SW:LAW:MEDIA-NOT-COMBAT]`
- `[SW:LAW:PROTECTED-PEOPLE]`
- `[SW:LAW:SAFE-ANIMALS]`
- `[SW:LAW:PHYSICAL-ACCEPTANCE]`
- `[SW:LAW:OFFLINE-RUNTIME]`

## Rules

- Every anchor must be unique within its file.
- Every replaceable subsystem should have both start and end markers.
- Anchors must describe responsibility, not a temporary implementation.
- Do not embed version numbers in stable anchor names.
- Do not use labels such as `LATEST`, `NEW`, `TEMP`, or `FIXED`.
- Design-law comments should explain what must remain true and why.
- Patch scripts should verify exactly one matching start and end anchor before replacement.
- A patch must fail rather than silently append a duplicate subsystem.

## Example design-law comment

```js
// [SW:LAW:DISTRICTS-FORWARD-ONLY]
// Time pickups may increase the timer, but the highest district reached is
// monotonic. Completed district transitions must never replay or downgrade.
```

## Migration order

Add anchors first to these high-risk areas:

1. audio engine and music routing
2. rampage feedback
3. district progression
4. tree and Gust response
5. Pull response
6. runtime cleanup
7. build identity

Do not perform a broad refactor merely to add anchors. Add them during focused subsystem work and verify behavior through the QA lane.
