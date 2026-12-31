# County art kit

How the counties after Lincoln are drawn, how to add or change one, and what
went wrong while building the first seven. Read `Docs/LINCOLN_ART_KIT.md` first:
the shapes, damage stages and materials work the same way there.

## The idea

A county is **one plan object** in `COUNTY_KITS`, filed under the county's
profile number (1 Prairie Junction, 2 Grain Belt, 3 State Fair, 4 Bayou Bend,
5 Pelican Key, 6 Port Delta, 7 Skyline Plaza, 8 Grand Central,
9 Broadcast Heights). The plan says what goes where and what colour it
is. The shared code does the rest.

A county with a plan is drawn with the art kit. A county without one keeps the
stock look, though today every county has one. Nothing else has to be switched on.

Two questions that used to be one:

- `artOn()` asks if this county is drawn with the kit. Lincoln always is.
- `lcActive()` asks if this is Lincoln itself: Hart Farm, Blue Creek, Cow 17's
  flight, Moo Brew orders.

`ctyNow()` hands back the plan, or `null` in Lincoln and the two stock counties.

## Where things are

Search the game file (`MechanicsLab/SevereWeather_Warning.html`) for the tag.

| Tag | What is there |
| --- | --- |
| `[SW:COUNTY:SWITCH]` | `COUNTY_KITS`, `ctyNow()`, `artOn()` |
| `[SW:COUNTY:SHARED]` | Every plan field explained, roads, poles, ground brushes, `ctyShell`, `ctyTown` |
| `[SW:COUNTY:DRESS]` | Lettering, paving, the `D` helpers for scenery, grass, the land past the map edge, radar |
| `[SW:COUNTY:SEA]` | Water, foam, the storm over water, boats that float, docks, bridges |
| `[SW:COUNTY:TALL]` | Everything about buildings taller than the storm is wide. See Towers, below |
| `[SW:COUNTY:PRAIRIE]` | Prairie Junction |
| `[SW:COUNTY:GRAIN]` | Grain Belt |
| `[SW:COUNTY:FAIR]` | State Fair |
| `[SW:COUNTY:BAYOU]` | Bayou Bend |
| `[SW:COUNTY:KEY]` | Pelican Key |
| `[SW:COUNTY:PORT]` | Port Delta |
| `[SW:COUNTY:SKYLINE]` | Skyline Plaza: `skyTower`, which builds a high-rise from a description, and the city itself |
| `[SW:VISUAL:SHRED]` | How the wind eats a building away. See Torn to shreds, below |
| `[SW:RIDES]` | Every fairground ride, in Lincoln too: who is on it, how it moves, how they get off, the organ |
| `[SW:GAMEPLAY:ROLLING]` | Everything that goes past and can be wrecked: trains, balloons, cable cars. See Things that move, below |
| `[SW:VISUAL:BREAKUP]` | How anything built with the kit comes apart, in Lincoln too. See Coming apart, below |
| `[SW:GAMEPLAY:OVERTIME]` | What happens when a county is finished with time on the clock |

Pictures are in `assets/art`: one `sky-*.webp` a county and `county-trees.webp`, both
painted by the scripts in `tools/county-art`, and one `press-*.webp` a county for the
newspaper and the map, which are photographs of the county itself in black and white.

## What is in a plan

- `look`: exposure, haze, sun, sky picture. The flat strip at the bottom of the sky
  picture has to be the same colour as `haze` and `low`, or the horizon shows a
  line. `funnel` is three colours for the plain storm, for a county whose sky is as
  dark as it is.
  `fall` is how much of the daylight is gone by the last district; leave it out and the
  light stays put, which is right for a county that is dark already.
- `height(x,z)`: the lie of the land. With `sea` set, anything lower is under water.
- `deck(x,z)`: piers, bridges and boardwalks the storm and the cows can cross.
- `span(r,ew)`: ends a road early, or leaves it out with `false`.
- `paint(b)`: the ground picture, drawn once in world units with the `b` brushes.
- `town(T)`: `T.add(kind, number, x, z, turn)` puts down something to wreck.
- `dress(D)`: scenery that scores nothing.
- `props`, `stops`, `subs`, `pads`, `gifts`, `lamps`, `poles`, `herd`: the small
  things. Goals need enough of them: a "launch 3" goal wants five or more.
- `landmark(kind)`: the two big ones. Their positions are in the county's blueprint
  (`[SW:WORLD:CAMPAIGN_IDENTITY]`), not in the plan.
- `tick(dt,t)`: anything that moves by itself. Nothing that is alive gets hurt. A machine can be: see Things
  that move.

A building is a line in `CTY_KINDS` (health, points, size, what it is made of) and
a shape in `LC_MORE`. `ctyShell` builds a whole house with all four damage stages
from a description of its walls, openings and roof. Fronts face **+Z**, toward the
play camera; a turn of `Math.PI/2` faces east.

## Towers

`tall:true` in a plan turns on `[SW:COUNTY:TALL]`. It was written for Skyline Plaza and meant
for all three Metro counties. Nothing in it runs anywhere else. It does five things:

- **The hole.** Anything standing between the camera and the storm turns to fine mesh around
  the storm, so nobody loses it behind a bank.
- **The lean.** Towers tip toward the wind and spring back. `give` in `CTY_KINDS` says how
  much; leave it out for 1. Under 13 high, nothing leans.
- **The lights.** Every lit window in the county is one draw. Every neon glow and wet
  reflection is another. When a substation goes, its quarters go dark: `grid` in the plan
  lists them, substation by substation.
- **The shade.** Plain boxes throw the shadows of the whole city in one draw.
- **The fall.** A tower loses its top half first and then the rest, both torn to shreds where they
  stand. See Torn to shreds, below.

A shape has to say a few things about itself while it is being built. `tallRec(kind,num,stage)`
hands it a record to write them in:

- `rec.win`: lit windows, `[x,y,z,turn,wide,high,tone,odds]`. `odds` is the chance that
  anybody is in.
- `rec.glow`: neon and reflections, `[x,y,z,wide,high,colour,flat,strength]`. `flat` lays it on
  the road.
- `rec.shade`: boxes that throw its shadow, `[x,y0,z,w,h,d]`. A shape that lists none throws its own.
- `rec.top`: how high the roof is. `rec.cut`: where it breaks. Leave `cut` at 0 for something that
  does not lose its top.

And it has **five stages, not four**. Stage 2 is what still stands after the break, stage 4 is the
half that came off, 3 is the pile. Stages 2 and 4 have to meet at `rec.cut`.

Most of the time none of that matters, because `skyTower(K,description,stage,rec)` does it all:
`tiers` stacked from the street up, a `skin` (`glass`, `piers`, `grid`, `punch`, `ribbon`), colours,
and a `crown` for the very top. `skyShell` is the same for low buildings, `skyKit` has the things
people keep on roofs, and `skyNeon` and `skyBlade` letter the signs.

## Coming apart

Nothing has to be drawn for this. The kit writes down every part it puts in a shape, and when a
building goes from one stage of damage to the next, whatever the first shape has and the second does not
is gathered into pieces and thrown. The three stages of damage are the only instructions it needs, so
**what is missing from a stage is what will be seen flying**. Drawing a stage as a smaller version of the
last one throws the whole building; leave the parts that survive exactly where they were.

The director's bar for it, 2026-12-27: "Make sure these still look good. Otherwise they'll stick out like a sore
thumb next to the rest of the artwork." What that takes:

- **A piece is a section of one wall or one slope of roof, never a corner.** A corner with some roof on it is a
  closed box, and boxes are what this was built to be rid of. Solid blocks are cut into sections with
  ragged ends, framing sticking out where it snapped, and a room's wallpaper on the back; roofs show rafters.
- **What was fixed to a wall goes with it**: windows, doors, trim, and its sign, on a board of its own.
  Something that stands out from a wall by more than two units is taken for a thing of its own.
- **Round things stay round.** Tanks, silos, domes and arched tin roofs come off in curved sheets. A pointed lid
  comes off whole, like a hat. Where the thing itself was round its rubble should be too: `ctyHeap` and `sfFallen` take
  `round`, the number of sides.
- **What was loose falls in the lumps it was in.** Three windows off a wall that is still standing are three
  windows, not a sheet of them in formation with the wall missing.
- **What nobody was meant to see does not fly.** The solid middle of a hoop round a tank, or of a rib under a roof;
  the slabs or the prism that fill a gable, of which only the two ends come off; and the dark boxes painted
  on to look like the inside of a room (anything darker than about an eighth).
  Nor do water and grain: they spill. Their colours are in `LC_LIQUID` and `LC_GRAIN`.
- **No plain blocks in a wreck.** A coloured cube standing in for a cabin, a crate or a seat is the first thing
  anybody sees. Draw the thing it was, in two or three pieces: `ctyCar` is a car off a big wheel, the way it lands.
- **Some things ought to end up as themselves.** Draw them with `ctyCarry(K,go)` at every stage: nothing for
  `go` while they are where they belong, and a turn and a move once they are not. The fire engine, the bronze cow and
  the gator with its mouth shut are done with it, and the storm does not throw a second one.
- **The words on a sign come off the building**, not the shape: there are more names over doors than kinds of shop.
- Pieces lie down flat, on the ground, and a little crooked.

One building coming apart is one draw, and one more if it had a sign. Shapes with a line in `CTY_KINDS`
come apart into a dozen pieces or so, and the pieces break into scraps in the air or where they land. Landmarks and roadside stops get
eighteen, which is the most there can be (`BREAK_MOST`), and theirs stay where they land. A shape is worked out ahead of time, one a frame, while the
morning paper is up; that takes two or three thousandths of a second each.

`BREAK_ACT` has a line for anything with more to say than that: `KIND(t,y)`, run once as it goes.
`breakFire`, `breakWater`, `breakGrain`, `breakSteam`, `breakRockets` and `breakFireworks` are there to be used.
A landmark that sets `runaway` on its data has a wheel that will leave it and roll through town, and `flyer`
a propeller that will take off.

**Look at it before calling it done**, standing, going and gone, with its neighbours in the picture.

## Torn to shreds

The director, 2026-12-28: "when the skyscraper it torn apart, they break in large chunks then disappear. The
buildings should fragment like they're being ripped apart by the wind." So nothing comes off as a block and
nothing fades away. `[SW:VISUAL:SHRED]` needs nothing drawn for it either: it takes the same missing parts as
Coming apart does.

- **The skin.** The missing part is drawn once more and eaten away in the shader, from the top and from the side the
  storm is on. `shredWhen` says when each spot goes. It is written twice, in the shader and in the script, and the
  two have to agree, or scraps leave from one place and holes open in another.
- **The bones.** Towers have floors and columns inside, made from `rec.shade`, that outlast the walls by a moment.
- **The scraps.** One leaves from each hole as it opens, in the colour of the wall that was there. They circle
  the storm; three in ten go up into the cloud and the rest come down and stay in the street until the storm passes over again.
- **The pieces** of Coming apart wait until the wall round them has gone, and end as scraps. A landmark's
  last pieces still stay where they land. Towers have none: any piece of one is too big.
- Cars and everything marked `small` are left out.

At most 900 scraps, 560 on BALANCED and 260 on LOW, in one draw; one more draw for each building while it is
going. Over the same destruction in Grand Central that is no more draws than before, up to 8,000 more triangles and
about half a millisecond of script a frame on a desktop.

## Rides

`RIDES` in `[SW:RIDES]` has a line for each thing cows can ride. The key is a prop's `kind`
or a building's, so a `carousel` prop or an `SFSWING` in any plan comes with passengers.

- `seats(u,p)` hands back a list of seats. Each is bolted to a mesh: `{on, k, m}`, where `m`
  is `rideAt(x,y,z,turn,size,lean)` on that mesh and `k` says which copy if the mesh has many.
  Leave a few empty. A slide has nothing to bolt to, so its seats have `path(r)` instead.
- `run(dt,r)` moves the parts that nothing else moves. `r.near` is 1 with the storm on top
  of the ride and 0 from 150 away. `r.jig` is a clock that runs faster with the storm close.
- `tune` is how loud its organ is. Leave it out and it has none.
- A ride that is neither a prop nor one building, like the coaster, is added by the plan
  itself with `aboard(add)`.

A prop with a moving half keeps it in its `userData`: the fifth entry of its `LC_PROPS` line
is a function that adds it.

One mesh draws every passenger in the county, and one more the ones who have got off. When a
ride is first hit they all leave by umbrella. They never land in the sea, in a building or on a
road, the storm can pick them up again but never keeps them, and the evening paper counts them.

## Things that move

`[SW:GAMEPLAY:ROLLING]`. Something that goes past is a prop with a `roll`, so every storm, power and headline can
already hit it. `roller(id, mesh, o)` puts it on the list; the comment above it explains `o`. Call it from `dress`, and
call `rollAt(r,x,z)` from `tick` wherever you move the mesh, until `r.off` is true. After that it is no longer yours.

- **Two knocks.** `destroyComedyProp` hands it to `rollHit`, which calls `o.hit(r,n)`. The first knock takes it off its rails and
  dents it (`rollShape(r,1)`, made from the shape you drew). The second scraps it (`rollDone`, or something louder).
- **In the air** it is a body, `r.b`, made by `rollLoose`. `rollToss` has the storm take it round, `rollThrow` aims it at something
  still standing that the camera can see. The list of what a body can be doing is above `rollLoose`.
- **Trains.** `rollTrain(id, cars, o)` and `rollTrainTick(T,dt)` do all of it, the pile-ups too. Each car says what it carries with
  `load`, and `rollSpill` and `rollBurst` say what comes of that. Ask `rollBusy(T,x)` before letting anybody over a level crossing.
- **Nobody is in it.** List whoever is aboard with `aboard(add)`, whose third argument is false once the thing is `off`. They leave by umbrella
  on the first knock.
- **The paper.** `pressNote('store', NAME, ...)`, and a line for NAME in `ROLL_NEWS`.
- **Same thing, different picture quality.** `dress` runs again when the quality changes, in the middle of a wreck if need be. `roller` finds the
  same one by its `id`. Whatever is only in your plan's `live` starts over.

Watch it from the play camera, from the south. The elevated train was fine from everywhere else.

What each of them does is in the comments above its functions, and the short version is in `Docs/BACKLOG.md`.

## The budget

Measured with the storm on at SHOWCASE, from 81 spots a county. Lincoln plays well on
the director's phone, so it is the yardstick.

| | Middle view | Busiest view |
| --- | --- | --- |
| Lincoln | 315 draws, 366,000 triangles | 505 draws, 542,000 triangles |
| The first six | 255 to 307, 276,000 to 335,000 | 446 to 475, 409,000 to 493,000 |
| Skyline Plaza | 261, 342,000 | 450, 530,000 |

Keep a new county under Lincoln in both. Give it about 150 things to wreck, worth 11,000
to 14,000 points; the stock towns had 128 worth 10,585. What they are worth
together does not matter much, because every town is brought up to the same strength when it is built
(`src/gameplay/run/town-strength.ts`), but how they compare does: a home is 115 health and 75 points, a big
store 260 and 220. Keep the health under two for every point. Skyline Plaza was first built at 3.3, because
towers ought to be tough, and it paid a third less than the town it replaced. The busiest view is always from
the south edge, looking north over everything.

## Traps, all of them real

- **Cards go black on their back.** A two-sided card on a material that takes light
  is unlit from behind. Use `MeshBasicMaterial` for grass and leaves.
- **Everything of one kind turns one colour.** Meshes of a kind share a material.
  Never set `material.color` on one of them; pass a tint instead.
- **Lamps shine through the storm.** Small lights have to be drawn before it.
  `D.lights` does that; your own `Points` will need `renderOrder = -.5`.
- **The storm vanishes over water.** The sea is see-through at the edge, so it draws
  first (`renderOrder = -1`).
- **The scar in the wrong place.** The ground scar is drawn on a picture of the map.
  It was scaled for a 900-wide map on an 800-wide one and drifted up to 25 units.
- **A shader that will not compile on a phone.** Every statement needs its `;`,
  including the last one before a `}`.
- **A roof over the fun.** The play camera looks down. Whatever is meant to be watched, like
  the bumper tractors, needs a hole in the roof.
- **A sign nobody can read.** Porch roofs and awnings hide the wall behind them from
  the play camera. Put the sign on the front of the awning or above the roof line.
- **A tower that bends.** A wall is one box from pavement to roof and its windows are not. On
  a curve they part company, and the office block loses its windows whenever the wind blows.
  It leans in a straight line.
- **Windows that flicker.** They lie flat on their walls, and a phone cannot tell which is in
  front from 280 away. A tall county moves the camera's near limit out to .8, and windows
  stand at least .07 proud.
- **A falling tower nobody can see.** The hole is in the towers' own material, and the best of it is
  right beside the storm. The part that is being torn off has a material without one.

## Checking a county

`pnpm run build:playtest`, then `node scripts/qa-counties.mjs`. In about two minutes it
finds anything in a road, in the water, inside its neighbour or on top of a pickup,
measures the busiest view, and plays each county to be sure that every single thing in it
can be wrecked and comes apart into its own pieces, every bonus goal finished, every passenger off
the rides, and the contractors in by the end. Name storms to play more than the tornado:
`node scripts/qa-counties.mjs tornado supercell derecho`.

What it cannot do is look. So look:

1. All four damage stages of every shape, side by side.
2. The play camera from eight or so spots, with the storm on and the buttons up.
3. All three storms, EF-5 as well as EF-1, and LOW as well as SHOWCASE.
