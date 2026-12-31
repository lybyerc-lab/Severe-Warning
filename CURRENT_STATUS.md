# Severe Weather Warning Current Status

**Last updated:** 2026-12-26 (this block; everything from "Canonical memory order" down is from 2026-08-04)  
**Repository:** `lybyerc-lab/Severe-Warning`  
**Production renderer:** Three.js r128  
**Primary target:** single-player Android landscape  
**Active gameplay source:** `MechanicsLab/SevereWeather_Warning.html`, with `assets/models`, `assets/art` and `src/`  
**Android packaging:** Capacitor 8.5.0 with offline local assets

## Right now

- **Lincoln County is rebuilt and playable from source.** New art for every building, vehicle, sign and prop, a new opening, new PULL, GUST and ZAP effects, and rain that falls. See `Docs/BACKLOG.md`.
- **The gate is the owner playing it.** After that, `qa` moves up to this branch.
- **Is this the current game?** The first section of `AGENTS.md` has a one-line check.
- The other nine counties still have the older art.

## Canonical identity

The full product name is **Severe Weather Warning**.

- `Heartland` is campaign and regional-content terminology.
- `Production Slice`, `Mechanics Lab`, and numbered modernization phases are engineering labels only.
- The player directly controls the storm.
- The response is a media circus, not a battle.
- People remain protected and are never targets.
- Animals and media crews remain invincible, non-targetable witnesses or safe slapstick participants.

### First law: nothing that moves is ever harmed

People are never harmed. Nothing that moves under its own power is ever a valid
target. Cattle, media crews, storm chasers and every future moving actor can be
lifted, spun, flung and landed, and are never damaged, never scored for damage,
and never destroyed.

Amended 2026-12-31 (`Docs/DECISIONS.md` D-016): a machine that moves can be
wrecked, as long as nobody is in it. Trains, balloons, cable cars and the like are
props, not actors, and whoever was aboard leaves by umbrella before the first
piece comes off. Chaser vans, the news helicopter and everything alive are as
untouchable as ever.

This is enforced, not documented. `damageTarget` is the single point every
hazard in the game reaches a target through -- gust, downburst, microburst, wind
wall, pull vortex, storm contact, chain cascade and the QA harness all funnel
through it -- and it refuses a protected actor before touching any state. A new
hazard cannot bypass the rule by existing.

Moving actors are marked with `markProtectedActor()` at construction and
recognised by `isProtectedActor()`, which also treats anything without a numeric
`health` as protected: an entity that was never built to be damaged is not a
target, and treating it as one is a bug either way.

Before this, the rule held only because moving actors were never pushed into
`targets`. That is an invariant kept by everyone remembering it, and its failure
would have been silent -- `damageTarget` would have computed
`Math.max(0, undefined - amount)` into `NaN` health rather than refusing.

`globalThis.__SW_NO_HARM_BLOCKS__` counts refusals so a run can assert the law
actively held rather than merely not having been exercised. See
`[SW:LAW:NO_HARM]` in the gameplay source.

Do not add a bypass. If a future actor needs to be destructible, it is not a
moving actor and does not get marked.

## Canonical memory order

> From here down this file is history from 2026-08-04, kept for the reasoning. The first law above still stands.

Use this order when sources conflict:

1. Current repository code and exact-commit build evidence
2. This file
3. `Docs/RECOVERED_KNOWLEDGE_BASE.md`
4. `Docs/ANTIGRAVITY_PHASE5_HANDOFF.md`
5. `Docs/MODERNIZATION_PLAN.md`
6. `Docs/MODERNIZATION_DEVICE_ACCEPTANCE_2026-08-04.md`
7. `Docs/SEVERE_WEATHER_MASTER_CONTEXT_HANDOFF.md`
8. `Docs/PRODUCT_VISION_AND_ROADMAP.md`
9. `Docs/DECISION_LOG.md` and dated decision records
10. Historical Unity, Godot, Babylon.js, and renderer-laboratory records

Chat is working context. Important decisions, deferred concepts, physical findings, and build evidence must be written back to the repository.

## Production decision

The enjoyable Three.js/WebGL game remains production. Capacitor packages the same local web build for Android.

- Three.js remains production.
- Unity and Godot remain historical experiments.
- Babylon.js remains archived research and must not be merged into production.
- Defold remains Plan B only for a narrowly measured blocker.
- Netlify is not part of this project.
- GitHub Actions remains the build and verification path.
- GitHub Pages is the approved future hosted QA-preview path.

### Inactive engine trees

The historical experiments are still in the repository, unbuilt and unshipped.
Each carries a README stating that it is inactive and pointing back here:

| Tree | Contents | Marker |
|---|---|---|
| `Assets/SevereWeather/`, `Packages/`, `ProjectSettings/` | Unity 6 slice, 34 C# files | `Assets/SevereWeather/README.md` |
| `Godot/` | Godot 4.7 scaffold, 3 files | `Godot/README.md` |

Neither is referenced by any workflow. Both were last touched in `be1d4e6`
(2026-08-04). They are retained because the engine-evaluation docs cite them
directly, and because `Tools/validate_project.py` asserts on several Unity files
-- removing either tree means updating that validator in the same change.

## Protected accepted behavior

Future work must preserve:

- direct storm controls
- mobile joystick and keyboard support
- Pull, Gust, and Grid Zap behavior
- no duplicate mobile ability activation
- continuous scoring across district boundaries
- exact 3.5x combo cap, +0.05 step, and 4.5-second decay
- time-driven, forward-only district progression
- three-minute real-time warning clock behavior
- pause and background time holding correctly
- exact Heartland campaign IDs, targets, stars, unlocks, and persistence shape
- retry and next-stop behavior
- QA4 input isolation
- deterministic reset and cleanup
- popup batching and rendering
- continuous wind ambience and recorded-effect direction
- protected people, safe animals, and invincible media crews

## Modernization status

The modernization is physically accepted through Phase 4. Phase 5 is next.

| Phase | Scope | Status | PR | Accepted head |
|---|---|---|---|---|
| 0 | Preserve V5.1 Three.js reference | Automated and hands-on reference accepted | #15 | `c49ba1c52ac58d3bd1c6e1d60d7e84cd28a16c72` |
| 1 | Vite, strict TypeScript, lifecycle, context, adapter, QA bridge | Automated and physical browser behavior accepted | #17 | `710ee8537e3d4ca6424b8bf32b282abae0dbfc28` |
| 2 | Render, simulation, and real run clocks; pause and run state | Automated and physical timing behavior accepted | #18 | `381014d3d7f4a128e5c6e285200fdb2790af94b5` |
| 3 | Typed keyboard/touch input and ability-command authority | Automated and physical control behavior accepted | #19 | `b9d55188f91ade720a50837f15591c91209098ad` |
| 4 | Scoring, districts, campaign, and persistence | Automated and physical acceptance complete; ready for review | #21 | `38125918bffdd712ae10731d4472adbf2051d838` |
| 5 | Rendering, camera, world, buildings, destruction | Next implementation phase | not opened | not started |
| 6 | Audio, UI, storage, platform lifecycle, formal QA completion | Planned | not opened | not started |
| 7 | Retire historical patch-chain production builds | Planned after parity | not opened | not started |

### Phase 1 sealed evidence

- Workflow run: `30870506335`
- Artifact ID: `8877735187`
- Artifact digest: `sha256:12274df6fed420048575ca8aeb380c7cdd0a8f67e6d04d03500108234273aa20`
- Owner verdict: `Good build`

### Phase 2 sealed evidence

- Final corrected head: `381014d3d7f4a128e5c6e285200fdb2790af94b5`
- Workflow run: `30884351261`
- Artifact ID: `8882537816`
- Artifact digest: `sha256:b35dcac9b266c21a9affc8aabcee0c999ce30904e02d43aba05179d38b28c9a6`
- Physical findings: manual pause held the clock; backgrounding held the clock; return did not jump the countdown
- A QA4 forensic overlay leaked into normal pause, was corrected, and the correction was inherited by later builds

### Phase 3 sealed evidence

- Head: `b9d55188f91ade720a50837f15591c91209098ad`
- Workflow run: `30910503447`
- Artifact ID: `8892944447`
- Artifact digest: `sha256:039e4e7697e5cee64ce2b7a9f514fa5979a5fd376a117a4a25b4c98740c202fa`
- APK SHA-256: `35be5607e44a0401b1843b3428450390b48b8620292a0b112e4a5a56944c0de5`
- Physical findings: joystick direction and release were good; Pull, Gust, and Grid Zap responded correctly; no duplicate activation, cooldown anomaly, stuck movement, pause problem, or background/resume defect was reported
- Owner verdict: `Everything was good!`

### Phase 4 sealed evidence

- Head: `38125918bffdd712ae10731d4472adbf2051d838`
- Workflow run: `30921480977`
- Artifact ID: `8897403311`
- Artifact name: `severe-weather-modernization-phase-4-46`
- Artifact digest: `sha256:91b94190e089a64028eb1497eecfdb4cd25a976282a0c0d529a42624ac8dbb05`
- APK SHA-256: `9e1f94e269cf4eeb5d6f58300752af61efb7e778a97c1d692fdd899e2ecda295`
- Exact-parity verification: `72/72`
- Physical findings: score remained continuous through all districts; max combo remained 3.5x; final score, objectives, stars, and Prairie Junction unlock were correct; results and campaign actions rendered correctly; no inherited control, pause, background, or QA-panel defect was reported
- Owner verdict: `Everything was good.`
- PR #21 was promoted from draft to ready for review and remains unmerged

## Phase 4 Antigravity audit lessons

The initial Antigravity Phase 4 submission was not accepted without review. The repository audit found and corrected:

- generated V5.1 output committed over the historical V4.3 source baseline
- no dedicated authoritative GitHub Actions or Android packaging workflow
- invented scoring values and timing
- a score-driven district model replacing accepted time-driven stages
- invented campaign and save fields
- an incorrect shortened State Fair stop ID
- tests that proved class presence rather than behavior parity
- inherited QA assumptions that did not recognize descendants
- a deterministic-scenario clock synchronization race

These lessons are now mandatory Phase 5 rules:

- never commit generated build output over the historical source
- add a clean-source provenance guard before TypeScript or browser QA
- map exact legacy behavior before creating typed contracts
- use typed mirrors and adapters before replacing accepted executors
- verify behavior, not marker strings
- do not invent visual, camera, destruction, quality, or lifecycle rules
- require a dedicated Phase 5 workflow and Android artifact

## Pull-request stack

The current production and modernization history is an intentional descendant chain:

`PR #13 -> PR #15 -> PR #16 -> PR #17 -> PR #18 -> PR #19 -> PR #20 -> PR #21`

- PR #13: Heartland campaign foundation
- PR #15: Three.js production visual slice
- PR #16: restored production context and modernization plan
- PR #17: Phase 1 modern shell
- PR #18: Phase 2 clocks and run state
- PR #19: Phase 3 input and abilities
- PR #20: recovered knowledge and Phase 4 handoff
- PR #21: Phase 4 scoring, districts, campaign, and persistence

PR #14 is the archived Babylon.js laboratory and is not part of the production chain.

PR #21 is ready for review. The earlier stack remains protected history. No PR may be merged, retargeted, closed, squashed, or rewritten without explicit owner approval and a reviewed integration plan.

## Recovered knowledge and deferred product work

The detailed recovered backlog remains preserved in:

`Docs/RECOVERED_KNOWLEDGE_BASE.md`

It includes:

- Moo Brew opening cinematic and generated newspaper recap
- deeper Cow 17 and farmyard behavior
- media and regional broadcast expansion
- complete Pull, Gust, and Grid Zap presentation contracts
- Heartland stop expansion and later regional campaigns
- advanced tornado forms and special variants
- storm progression and mastery questions
- terrain and objects that diminish storm power
- art pipeline, data-driven world assembly, and reusable destruction definitions
- GitHub Pages QA preview
- release-vs-QA package separation
- broader Android device, heat, battery, safe-area, and process-restart testing

## Known remaining gaps

- Normal production builds still depend on the historical patch chain.
- Large generated inline runtime sections and shared lexical scope remain.
- Renderer, scene, camera, atmosphere, world, buildings, and destruction ownership remain inside the legacy runtime.
- Hart Farm is authored but is not yet a reusable data-driven destruction definition.
- A second structure has not yet proven reusable five-stage destruction.
- The art pipeline is approved conceptually but not operationalized with validation and mobile budgets.
- GitHub Pages QA preview is not deployed.
- Most physical evidence comes from a high-end Galaxy S26 Ultra rather than a device matrix.
- Heat, battery, prolonged session behavior, process death, and older-device performance remain incompletely measured.
- One Phase 2 screenshot showed top-title crowding in one landscape geometry; later results fit correctly. Preserve this as a responsive regression case.
- QA build identity remains visible by design in QA artifacts and must be removed from a player release candidate.
- Three.js r128 remains intentionally frozen until architecture parity is established.

## Immediate next action

1. Preserve this documentation branch as the Phase 5 handoff baseline.
2. Give Antigravity the bounded assignment in `Docs/ANTIGRAVITY_PHASE5_HANDOFF.md`.
3. Require Antigravity to create its own descendant branch. One writer per branch.
4. Extract scene, renderer, camera, atmosphere, world, and destruction observations behind typed contracts without redesigning presentation.
5. Make Hart Farm the first reusable five-stage setpiece definition and prove the same contract on one second existing structure.
6. Run the complete inherited parity suite plus fixed visual comparisons, scene lifecycle checks, destruction-state tests, performance evidence, Android synchronization, and APK assembly.
7. Produce one consolidated browser review and one Android APK for physical acceptance.

## Working protocol

- Repository truth outranks chat memory.
- One writer per branch.
- Work in coherent milestones, not tiny build fragments.
- Preserve accepted behavior before cleanup.
- Do not mix architecture migration, Three.js upgrade, major visual redesign, content expansion, and gameplay redesign.
- Automated success is necessary but never substitutes for physical Android acceptance.
