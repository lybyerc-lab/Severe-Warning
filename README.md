# Severe Weather Warning

**Severe Weather Warning** is a mobile-first, single-player arcade destruction game in which the player directly controls the storm.

The active production game is the Three.js/WebGL build rooted at `MechanicsLab/SevereWeather_Warning.html`. Capacitor packages the same offline web build for Android landscape play. Unity, Godot, and Babylon.js work remain preserved as experiments or historical evidence and are not the active production path.

## Canonical identity

- Full product name: **Severe Weather Warning**
- Current campaign/content family: **Heartland**
- Production renderer: **Three.js**
- Primary platform: **Android landscape**
- Browser build: QA and rapid gameplay review
- Android build: physical touch, performance, audio, lifecycle, heat, and battery acceptance

“Heartland” is campaign terminology, not a replacement title for the game.

## Start here

- **Working on the game?** Read `AGENTS.md`. Its first section has a one-line check
  that you are on the current game and not an older copy.
- **Playing it?** https://lybyerc-lab.github.io/Severe-Warning/blue-creek/
- **Building it?** `pnpm install`, then `pnpm run build` for the standard game in
  `www/`, or `pnpm run build:playtest` for the one-page version behind the link above.

## Protected gameplay baseline

Modernization and visual work must preserve the accepted behavior already proven in the current production game:

- direct storm control
- Pull, Gust, and Grid Zap behavior
- continuous scoring across district boundaries
- forward-only district progression
- three-minute real-time warning clock
- Heartland campaign progression and persistence contracts
- QA4 input isolation and deterministic runtime checks
- popup batching and rendering behavior
- deterministic cleanup and reset behavior
- recorded-effect and continuous wind-audio direction
- people protected and never targetable
- animals invincible, non-targetable, and used only for safe slapstick
- news crews and storm chasers as invincible witnesses, never enemies

## Engine decisions

- Three.js remains the production renderer.
- Babylon.js is archived laboratory evidence and should not receive continued migration investment.
- Defold is the strongest current Plan B engine, but only for a tightly bounded proof that tests a specific measured Three.js limitation.
- No engine rewrite is justified by visual dissatisfaction alone.
- The immediate strategy is to improve the Three.js asset, art, destruction, rendering, and authoring pipeline.

## Production modernization (planned August 2026, partly done)

The patch chain is gone: the game file is edited directly and packed by one build. The run economy and the modern shell have moved to TypeScript in `src/`. The direction for the rest is unchanged:

- Vite-based build and development server
- strict TypeScript
- real ES modules instead of generated inline script concatenation
- explicit `GameApp`, lifecycle, and shared game-context contracts
- clear ownership for gameplay, rendering, world, audio, input, persistence, UI, and QA systems
- data-driven campaign, district, landmark, building, and destruction definitions
- a formal QA bridge instead of incidental `globalThis` access
- continued Capacitor Android packaging
- retirement of historical patch scripts only after verified parity

The modernization must be performed as a controlled migration, not a ground-up gameplay rewrite.

## QA and hosting boundary

The play page is hosted on GitHub Pages and published by `.github/workflows/qa-pages-playtest.yml` on `main`, which pins one exact commit and checks the published page against it byte for byte.

- Publishing is the owner's call every time. Ask first.
- Do not use Netlify for this project unless the owner explicitly changes that decision.
- Do not describe a packaged preview as a deployed site.

## Repository map

- `MechanicsLab/`: active Three.js game source and preserved browser laboratories
- `android/`: Capacitor Android project
- `scripts/`: build, patch, verification, QA, and packaging tools
- `Docs/`: product direction, current decisions, device evidence, and historical records
- `Experiments/`: isolated renderer and visual-engine research
- `Godot/`: preserved migration experiment
- `Assets/`, `Packages/`, `ProjectSettings/`: preserved Unity history

## Required reading before implementation

`AGENTS.md` holds the list and the order, so it is kept in one place.

The repository is the durable project record. Chat is working context until the resulting decisions and evidence are committed here.
