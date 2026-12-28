# County art kit

How the counties after Lincoln are drawn, how to add or change one, and what
went wrong while building the first six. Read `Docs/LINCOLN_ART_KIT.md` first:
the shapes, damage stages and materials work the same way there.

## The idea

A county is **one plan object** in `COUNTY_KITS`, filed under the county's
profile number (1 Prairie Junction, 2 Grain Belt, 3 State Fair, 4 Bayou Bend,
5 Pelican Key, 6 Port Delta). The plan says what goes where and what colour it
is. The shared code does the rest.

A county with a plan is drawn with the art kit. A county without one keeps the
stock look, which today is the three Metro counties. Nothing else has to be
switched on.

Two questions that used to be one:

- `artOn()` asks if this county is drawn with the kit. Lincoln always is.
- `lcActive()` asks if this is Lincoln itself: Hart Farm, Blue Creek, Cow 17's
  flight, Moo Brew orders.

`ctyNow()` hands back the plan, or `null` in Lincoln and Metro.

## Where things are

Search the game file (`MechanicsLab/SevereWeather_Warning.html`) for the tag.

| Tag | What is there |
| --- | --- |
| `[SW:COUNTY:SWITCH]` | `COUNTY_KITS`, `ctyNow()`, `artOn()` |
| `[SW:COUNTY:SHARED]` | Every plan field explained, roads, poles, ground brushes, `ctyShell`, `ctyTown` |
| `[SW:COUNTY:DRESS]` | Lettering, paving, the `D` helpers for scenery, grass, the land past the map edge, radar |
| `[SW:COUNTY:SEA]` | Water, foam, the storm over water, boats that float, docks, bridges |
| `[SW:COUNTY:PRAIRIE]` | Prairie Junction |
| `[SW:COUNTY:GRAIN]` | Grain Belt |
| `[SW:COUNTY:FAIR]` | State Fair |
| `[SW:COUNTY:BAYOU]` | Bayou Bend |
| `[SW:COUNTY:KEY]` | Pelican Key |
| `[SW:COUNTY:PORT]` | Port Delta |
| `[SW:RIDES]` | Every fairground ride, in Lincoln too: who is on it, how it moves, how they get off, the organ |

Pictures are in `assets/art`: one `sky-*.webp` a county and `county-trees.webp`, both
painted by the scripts in `tools/county-art`, and one `press-*.webp` a county for the
newspaper and the map, which are photographs of the county itself in black and white.

## What is in a plan

- `look`: exposure, haze, sun, sky picture. The flat strip at the bottom of the sky
  picture has to be the same colour as `haze` and `low`, or the horizon shows a
  line. `funnel` is three colours for the plain storm, for a county whose sky is as
  dark as it is.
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
- `tick(dt,t)`: anything that moves by itself. Nothing that is alive gets hurt.

A building is a line in `CTY_KINDS` (health, points, size, what it is made of) and
a shape in `LC_MORE`. `ctyShell` builds a whole house with all four damage stages
from a description of its walls, openings and roof. Fronts face **+Z**, toward the
play camera; a turn of `Math.PI/2` faces east.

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

## The budget

Measured with the storm on at SHOWCASE, from 81 spots a county. Lincoln plays well on
the director's phone, so it is the yardstick.

| | Middle view | Busiest view |
| --- | --- | --- |
| Lincoln | 315 draws, 366,000 triangles | 505 draws, 542,000 triangles |
| The new six | 255 to 307, 276,000 to 335,000 | 446 to 475, 409,000 to 493,000 |

Keep a new county under Lincoln in both. Give it about 150 things to wreck, worth 11,000
to 13,000 points; the stock towns had 128 worth 10,585. The busiest view is always from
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

## Checking a county

`pnpm run build:playtest`, then `node scripts/qa-counties.mjs`. In about two minutes it
finds anything in a road, in the water, inside its neighbour or on top of a pickup,
measures the busiest view, and plays each county to be sure that every single thing in it
can be wrecked, every bonus goal finished and every passenger off the rides. Name storms to play more than the tornado:
`node scripts/qa-counties.mjs tornado supercell derecho`.

What it cannot do is look. So look:

1. All four damage stages of every shape, side by side.
2. The play camera from eight or so spots, with the storm on and the buttons up.
3. All three storms, EF-5 as well as EF-1, and LOW as well as SHOWCASE.
