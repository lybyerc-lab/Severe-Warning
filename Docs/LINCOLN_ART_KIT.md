# Lincoln County art kit

How Lincoln's buildings, vehicles, signs and props are made, where each part
lives, and the mistakes that have already cost a day. Read it before adding to
the county.

## The idea

Lincoln does not use the `.glb` models. Every object is built in code from a few
simple shapes, coloured on its corners and baked into **one mesh**, so a store
with a hundred parts costs one draw. Damage swaps the whole mesh: stage 0 is
intact, 1 and 2 are damaged, 3 is the wreck. Whatever one stage has and the next does not is
what gets thrown (`Docs/COUNTY_ART_KIT.md`, "Coming apart"), so stage 1 loses its roof and keeps what is nailed
to its walls, less a window or two.

Two switches decide who gets what. `artOn()` is true in every county drawn with
this kit: Lincoln, and the nine in `Docs/COUNTY_ART_KIT.md`. `lcActive()` is true
only in Lincoln itself. A new shape or effect goes behind `artOn()`; something that
belongs to Hart Farm, Blue Creek or Cow 17's flight goes behind `lcActive()`.

## Where things are

Search the game file (`MechanicsLab/SevereWeather_Warning.html`) for the tag.

| Tag | What is there |
| --- | --- |
| `[SW:LINCOLN:LIGHT]` | Sky and leaf pictures, orchards, field colours, ground shadows |
| `[SW:LINCOLN:OPENING_SET]` | Cow 17, the mug and the barn front for the Moo Brew opening |
| `[SW:LINCOLN:KIT]` | `lcActive()`, the shape helpers, how props are fitted between buildings |
| `[SW:LINCOLN:BIG_STORES]` | Moo-Mart, Udder Value, the courthouse and the rest, with signs and car parks |
| `[SW:LINCOLN:HART_FARM]` | Barn, farmhouse, silo, windmill, tractor, paddock |
| `[SW:LINCOLN:LANDING_PADS]` | The four hay bale targets |
| `[SW:LINCOLN:MAP_EDGE]` | Fields and roads past the playable square |
| `[SW:LINCOLN:STORM_POWERS]` | How PULL, GUST and ZAP look, and how far GUST and ZAP reach |
| `[SW:LINCOLN:VEHICLES]` | Traffic, news vans, storm chasers, dealership cars |
| `[SW:LINCOLN:LETTERING]` | One shared picture for every small sign |
| `[SW:LINCOLN:PROPS]` | Yard, street and fair shapes, substations, pickups, helicopter |
| `[SW:LINCOLN:STREET_LIFE]` | Puts those shapes in the world; lamps, headlights. The rides are in `[SW:RIDES]` |
| `[SW:LINCOLN:GROUND]` | Sidewalks, crosswalks, the railroad, wheat, rocks |
| `[SW:LINCOLN:BUILDINGS]` | `lcGeo(kind, number, stage)`: homes, shops, barns, warehouses, trees |
| `[SW:LINCOLN:CREEK]` | Water, banks, bridges |
| `[SW:LINCOLN:MOO_BREW_COMBO]` | Three shops in time for an order |
| `[SW:LINCOLN:FLIGHT_17]` | Launching Cow 17 with GUST |
| `[SW:COWS:SHAPE]` | The cow: one sculpted mesh in four sizes and four coats, made by `tools/asset-pipeline/sculpt-cow.py`. All counties |
| `[SW:COWS:HERD]` | What every cow does on the ground: grazes, strolls, panics near the storm. All counties |
| `[SW:COWS:FLYING]` | What every cow does in the air: the flail, the pose, the landing. All counties |
| `[SW:LINCOLN:LIFECYCLE]` | Reset for a new run, then one tick a frame |
| `[SW:LINCOLN:LANDSCAPE]` | Trees, fences, fields, bank details |

## Making a new shape

Add a function to `LC_MORE`, named in capitals. It is handed the helpers:

```js
BENCH({B, D}) {
  B(0x99643b, 0, 1, 0, 3, .2, .9);          // box:  colour, x y z, width height depth, turns
  for (const s of [-1, 1]) D(0x4a4d55, s * 1.2, .5, 0, .1, .1, 1, 6); // drum: colour, x y z, top, bottom, height, sides
}
```

`B` box, `D` drum, `F` faceted ball (20 triangles), `R` smooth ball (about 250), `P` any
Three.js shape. Stand it on y = 0 and face the front toward **+Z**, where the
play camera is. `lcKitMesh('BENCH')` gives you the finished mesh.

The bottom three units are shaded darker, which suits a house and ruins a
mailbox. For anything small set `LC_LOW.BENCH = 1.2`; 9 turns the shading off.

## Traps, all of them real

- **The page dies at startup.** The game is two scripts and the first one builds
  the world before the second has run. Anything the world needs while it is being
  built must be in the first script. `typeof name` does not protect you from a
  `const` further down the same script; it throws. Use `try`.
- **Art turns black.** An instanced mesh must not share a material with ordinary
  meshes, or with instanced meshes that have their own colours. Use `lcMat` for
  single objects, `lcMany` for instanced ones, `lcManyTinted` for instanced ones
  with a colour each.
- **Most copies turn black.** `setColorAt` sizes its colour list from `count` the
  first time you call it. Set the full count first.
- **A big shadow under a small thing.** The shadow pass sizes by type. Car-sized
  objects need `small: true` in their mesh data.
- **It drifts between runs.** Never place anything with `Math.random()`. The
  county is rebuilt every run and has to come out the same.
- **It works alone and overlaps in place.** Check it against its neighbours, the
  roads and the pickups. One pickup sat inside a store where nobody could see it.

## Checking your work

1. `pnpm run build:playtest`
2. `node scripts/qa-lincoln-play-page.mjs` plays through the page and leaves
   screenshots in `qa-artifacts/playtest/shots`.
3. Look at it from the play camera as well as up close. Most things that look
   fine up close are unreadable at play distance, and the other way round.
