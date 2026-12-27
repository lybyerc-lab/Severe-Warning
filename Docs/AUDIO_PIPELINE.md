# Production Audio Pipeline

## How it works now

`assets/sounds` holds the recordings and `sources.json`, which says who made each one,
where it came from and on what terms. A file that is not listed there will not build.
`pnpm run audio:generate` turns them into one sound file in `assets/audio`:

1. `scripts/generate-storm-audio.mjs` cuts, bends, layers and levels them at 32 kHz.
2. `scripts/append-rampage-music.mjs` adds the score.

To add a sound: put the recording in `assets/sounds`, credit it, `add('name_1', ...)` in
the script, name it in `AUDIO_VARIANTS` in the game, and raise the clip count in
`verify-qa-package.mjs`. That check also fails if the game asks for a name with no clip.

The game plays it through four buses into a limiter. `STORM_BEDS` is what each storm
sounds like on its own, `ABILITY_SOUNDS` is the buttons, `SOUND_LEVELS` the rest and
`SOUND_GAPS` how soon a thing may be heard again. Keep the weight of a sound between 200
and 2,000 Hz: below that a phone speaker plays nothing at all.

## Principle

Continuous weather can use procedural layers. Physical impacts require real recorded or professionally authored source material.

## Mixer buses

- Master
- Weather Bed
- Wind Pressure
- Rain and Hail
- Thunder and Electricity
- Structural Impacts
- Debris
- Environment
- UI and Broadcast

## Lightning event stack

1. immediate electrical snap
2. close pressure crack
3. low-frequency body
4. reflected or distant thunder tail
5. environment response such as transformer burst or glass reaction

Simple oscillator beeps are prohibited for final lightning impact.

## Hail material sets

- asphalt
- metal roof
- glass
- vehicle body
- crop field
- water
- wood siding

## Destruction material sets

- timber strain and snap
- sheet-metal flex and tear
- glass crack and burst
- masonry chip and collapse
- vehicle suspension, panel, and impact
- power equipment arc and transformer burst

## Mobile validation

Audio must be tested on:

- phone speaker
- earbuds
- low volume
- noisy room
- sustained play for fatigue

The mix must preserve useful gameplay information without becoming a constant wall of noise.
