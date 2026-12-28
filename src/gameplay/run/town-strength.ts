// [SW:ARCH:TOWN_STRENGTH]
// How much wrecking a county holds, and what is paid for finishing it.
//
// "It's fairly easy to finish destroying the whole map with time left in the
// clock." He was right, and by a lot. A bot that plays about as well as he does
// cleared eight counties in 115 to 149 seconds of a clock that runs 180 or more, one
// with three upgrades in 94 to 140, and then the storm starved in an empty county
// until the run ended itself. The towns held 13,000 to 20,000 health.
//
// So every county is made to hold the same, and more. The town plans go on saying how
// a barn compares with a bank; this says what all of it adds up to. Points go up with
// the health, by less, because a run now has more of it to find.
//
// The first version of this made the town tougher for everybody, and beginners paid for
// it: they spend most of a run small, and it took them 84 seconds to reach EF-3 instead
// of 60. So a small storm meets the town as it was drawn, and the rest of the strength
// comes in as the storm grows. See strengthMet().
//
// Measured after, two runs a county: the same two bots clear a county in 136 to 205
// seconds and 118 to 187, or not at all. Seven runs of Lincoln by a bot that plays like
// a first-timer: EF-3 at 58 seconds, 54,900 points. The live game: 60 seconds, 54,200.
//
// Pure: no THREE, no DOM, no globals. The game adds up a town once, when it is
// built, and multiplies.

export const TOWN = Object.freeze({
  /** Health all the buildings in a county add up to. */
  health: 30_000,
  /** Points all of them add up to, before combos and the county's own multiplier. */
  points: 15_500,
  /** Landmarks have their own health, and are the same everywhere. */
  landmark: 1.5,
  /** No building is made more than this much tougher, however small its town. */
  toughest: 2.3,
  /** Nor worth more than this much more. */
  richest: 1.75,
});

export interface TownStrength {
  /** Multiply every building's health by this. */
  readonly health: number;
  /** And its points by this. */
  readonly points: number;
}

const between = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** What it takes to bring a town up to strength. Never less than 1: a town that already holds enough is left alone. */
export function townStrength(health: number, points: number): TownStrength {
  const lift = (has: number, wants: number, most: number): number =>
    Number.isFinite(has) && has > 0 ? between(wants / has, 1, most) : 1;
  return Object.freeze({
    health: lift(health, TOWN.health, TOWN.toughest),
    points: lift(points, TOWN.points, TOWN.richest),
  });
}

/** The storm's own multiplier at the size where a town starts to be any tougher, and at full size. */
const NOTICED = 1.25;
const FULL = 3.8;

/**
 * How much of that extra strength a storm of this size meets: none of it at EF-0 and
 * EF-1, about half at EF-3, all of it at EF-5. Without this the people who paid for it
 * were beginners, who spend most of a run small and were not the ones clearing counties:
 * they took 84 seconds to reach EF-3 instead of 60. The curve is steep enough that a
 * bigger storm still always knocks things down faster than a smaller one.
 */
export function strengthMet(multiplier: number): number {
  const size = Number.isFinite(multiplier) ? multiplier : 1;
  return 1 - between((FULL - size) / (FULL - NOTICED), 0, 1) ** 1.4;
}

/** What to multiply a hit on a strengthened building by. `health` is the town's, from townStrength(). */
export function hitOn(multiplier: number, health: number): number {
  return 1 + (health - 1) * (1 - strengthMet(multiplier));
}

/** What share of its strengthened worth a building pays when it goes. `points` is the town's, from townStrength(). */
export function worthOf(multiplier: number, points: number): number {
  return (1 + (points - 1) * strengthMet(multiplier)) / points;
}

/**
 * Points for a clean sweep: something for doing it, and more for every second
 * still on the clock, so that being quick is never worth less than dawdling.
 */
export function sweepPoints(secondsLeft: number): number {
  const seconds = Number.isFinite(secondsLeft) ? Math.max(0, Math.floor(secondsLeft)) : 0;
  return 1_000 + 25 * seconds;
}
