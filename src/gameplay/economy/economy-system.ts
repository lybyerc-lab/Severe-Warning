// [SW:ARCH:ECONOMY_SYSTEM]
// The run economy, as pure functions. No THREE, no DOM, no globals.
//
// GROWTH IS EARNED BY WRECKING THINGS, AND BY NOTHING ELSE.
//
// Players take that for granted, and for a long time it was not true. The ladder
// was first a set of absolute scores a tenth of what a real run makes, then a set
// of fractions of the county's star target, which is what a PASSING run scores
// and not what a good one does. Both times every gate was cleared before its
// district opened, so the clock handed out the sizes: EF-3 at one minute, EF-5 at
// two, whoever was driving. On top of that the biggest things in town were locked
// to the same clock, so a first-time player who drove straight to the Ferris
// wheel bounced off it for two minutes with nothing on screen to say why.
//
// So: the rungs below are points of damage measured against whole runs by weak,
// average and strong drivers, no district holds a storm down any more, and the
// things a small storm cannot break ask for a SIZE (see SIZE_NEEDED), never for
// a time.
import type { EfRating, Grade, GradeInput, Growth, RunStage } from './economy-contracts.ts';

/**
 * Points at which each size is earned in a county that pays x1.00. Counties that
 * pay more per building ask for proportionally more, so the same wreckage grows
 * the storm by the same amount everywhere.
 *
 * From thirty whole runs across five counties: a wandering first-timer reaches
 * EF-3 in 30-75 seconds and EF-4 around the two-minute mark; somebody who aims at
 * things gets EF-3 inside the first minute and EF-5 with a minute or less to go.
 * Before this every one of them got EF-3 at 65 seconds and EF-5 at 125.
 */
export const EF_LADDER = Object.freeze({
  ef1: 900,
  ef2: 4_500,
  ef3: 16_000,
  ef4: 38_000,
  ef5: 75_000,
});

/**
 * The size nobody falls below once a district opens. The last district holds the
 * fairground rides, so its floor is the size that can take them: a player having
 * a bad run still gets the Ferris wheel in the final minute.
 */
export const STAGE_FLOOR = Object.freeze({ 1: 0, 2: 1, 3: 3 });

/**
 * How big a storm has to be before a thing will come up. Anything not listed can
 * be taken at any size. Two steps on purpose: "signs need an EF-2" and "the big
 * stuff needs an EF-3" is as much as anyone should have to learn mid-storm.
 */
export const SIZE_NEEDED: Readonly<Record<string, number>> = Object.freeze({
  billboard: 2,
  coffee: 2,
  corndog: 2,
  ferris: 3,
  carousel: 3,
  landmark: 3,
});

export function sizeNeeded(kind: string): number {
  return Object.prototype.hasOwnProperty.call(SIZE_NEEDED, kind) ? SIZE_NEEDED[kind]! : 0;
}

/** Used when no county is active yet; matches the first county's target. */
export const DEFAULT_SCORE_TARGET = 45_000;

const RATING = Object.freeze({
  ef0: Object.freeze({ badge: 'EF-0', multiplier: 1.0, funnelScale: 1.0 }),
  ef1: Object.freeze({ badge: 'EF-1', multiplier: 1.25, funnelScale: 1.1 }),
  ef2: Object.freeze({ badge: 'EF-2', multiplier: 1.6, funnelScale: 1.25 }),
  ef3: Object.freeze({ badge: 'EF-3', multiplier: 2.2, funnelScale: 1.5 }),
  ef4: Object.freeze({ badge: 'EF-4', multiplier: 2.8, funnelScale: 1.8 }),
  ef5: Object.freeze({ badge: 'EF-5', multiplier: 3.8, funnelScale: 2.2 }),
});

/** The rungs in order, so a rank can be turned back into a rating. */
const RATING_BY_RANK = Object.freeze([
  RATING.ef0, RATING.ef1, RATING.ef2, RATING.ef3, RATING.ef4, RATING.ef5,
]);

/**
 * Seconds a skipped rung is held before the climb continues.
 *
 * Long enough to read the badge and see the funnel grow, short enough that the
 * lower multiplier it implies costs a rounding error on a run that finishes
 * above 100,000.
 */
export const EF_PROMOTION_DWELL_SECONDS = 2.5;

/** EF-0..EF-5 as a number. Anything unparseable is -1 and never wins a compare. */
export function efRungRank(badge: string): number {
  const match = /EF-(\d)/.exec(String(badge));
  if (!match) return -1;
  const rank = Number(match[1]);
  return rank >= 0 && rank < RATING_BY_RANK.length ? rank : -1;
}

/**
 * The rating to SHOW, given the rating that has been EARNED.
 *
 * Reported from play on 2026-08-29: "the tornado never hits EF-3, it goes from
 * 2 to 4." District ceilings caused that one, and they are gone, but a single big
 * chain reaction or a district floor can still carry a storm past two rungs in
 * one frame, and nothing in the ladder itself requires the climb to be walked.
 *
 * So the badge climbs AT MOST ONE RUNG PER EF_PROMOTION_DWELL_SECONDS. Every
 * rung is therefore displayed -- badge, multiplier and funnel scale together,
 * since a ticker reading EF-3 while a 2.8x multiplier is paid would be its own
 * bug -- and each is legible before the next arrives.
 *
 * The rate limit has to cover the LAST rung of a climb as well as the skipped
 * ones. An earlier version exempted single-rung promotions, reasoning that a
 * naturally earned rung should never be delayed; live probing showed why that
 * is wrong. Once the ladder has stepped EF-2 -> EF-3, the remaining climb to
 * EF-4 IS a single rung, so it was exempt and fired on the very next frame:
 * EF-3 was displayed for about a tenth of a second, which is the original bug
 * with extra steps. In natural play rungs are tens of seconds apart and the
 * limit never binds.
 *
 * Deliberately asymmetric: only promotions are held. A demotion is immediate,
 * because showing a rating the score no longer supports would overstate the
 * storm, and stepping down through rungs would be a second animation nobody
 * asked for.
 *
 * `secondsSinceChange` is measured on the run clock, so it does not advance
 * while the game is paused.
 */
export function stepEfRating(
  displayedBadge: string,
  earned: EfRating,
  secondsSinceChange: number,
): EfRating {
  const from = efRungRank(displayedBadge);
  const to = efRungRank(earned.badge);
  // No history to step from (first update of a run, or an unreadable badge):
  // show what was earned rather than inventing a climb.
  if (from < 0 || to < 0) return earned;
  // Demotions and holds are immediate.
  if (to <= from) return earned;
  const held = Number.isFinite(secondsSinceChange) ? secondsSinceChange : 0;
  return held >= EF_PROMOTION_DWELL_SECONDS ? RATING_BY_RANK[from + 1]! : RATING_BY_RANK[from]!;
}

function safeTarget(scoreTarget: number): number {
  return Number.isFinite(scoreTarget) && scoreTarget > 0 ? scoreTarget : DEFAULT_SCORE_TARGET;
}

const RUNGS = Object.freeze(['ef1', 'ef2', 'ef3', 'ef4', 'ef5'] as const);

/** Score at which `rung` is earned, given what the county pays for damage. */
export function efScoreThreshold(rung: keyof typeof EF_LADDER, scoreMultiplier: number): number {
  const pays = Number.isFinite(scoreMultiplier) && scoreMultiplier > 0 ? scoreMultiplier : 1;
  return Math.round(EF_LADDER[rung] * pays);
}

/**
 * The rating a storm has earned.
 *
 * There used to be a ceiling per district (EF-2, then EF-4). It is gone: a player
 * wrecking everything in sight and watching the badge refuse to move is being
 * told the wrong thing about how the game works. Only the floor is left.
 */
export function resolveEfRating(stage: RunStage, destructionScore: number, scoreMultiplier: number): EfRating {
  const score = Number.isFinite(destructionScore) ? destructionScore : 0;
  let rank: number = STAGE_FLOOR[stage] ?? 0;
  RUNGS.forEach((rung, i) => { if (score >= efScoreThreshold(rung, scoreMultiplier)) rank = Math.max(rank, i + 1); });
  return RATING_BY_RANK[rank]!;
}

/** How far along the storm is toward its next size, for the meter in the HUD. */
export function growthToward(displayedBadge: string, destructionScore: number, scoreMultiplier: number): Growth {
  const rank = Math.max(0, efRungRank(displayedBadge));
  const score = Number.isFinite(destructionScore) ? Math.max(0, destructionScore) : 0;
  if (rank >= RUNGS.length) return { rank, next: null, fill: 1, togo: 0 };
  const to = efScoreThreshold(RUNGS[rank]!, scoreMultiplier);
  const start = rank > 0 ? efScoreThreshold(RUNGS[rank - 1]!, scoreMultiplier) : 0;
  // A district's floor can lift a storm above what it has earned. Its bar then
  // starts from nothing, so that wrecking things still visibly moves it.
  const from = score >= start ? start : 0;
  return { rank, next: rank + 1, fill: Math.min(1, Math.max(0, (score - from) / (to - from))), togo: Math.max(0, Math.ceil(to - score)) };
}

/**
 * The end-of-run grade.
 *
 * The top two grades require the storm's FIRST objective - the one with content
 * behind it. Grading on objectivesDone alone let a run that shattered nothing
 * take an A, because the other two objectives were themselves just score gates.
 * Campaign stars and level unlocks never consult this, so tightening it cannot
 * block progression.
 */
export function resolveGrade(input: GradeInput): Grade {
  const target = safeTarget(input.scoreTarget);
  const score = Number.isFinite(input.destructionScore) ? input.destructionScore : 0;
  if (input.objectivesDone >= 3 && score >= target * 1.5) return 'S+';
  if (input.contentObjectiveDone && score >= target) return 'A';
  if (input.objectivesDone >= 1 && score >= target * 0.4) return 'B';
  if (score >= target * 0.1) return 'C';
  return 'F';
}

/**
 * Campaign stars for a finished run.
 *
 * The `||` on one star is deliberate and load-bearing: a player who completes
 * two objectives clears the county whatever they scored, so a mis-tuned score
 * target can never hard-block the campaign.
 */
export function resolveStars(destructionScore: number, scoreTarget: number, objectivesDone: number): 0 | 1 | 2 | 3 {
  const target = safeTarget(scoreTarget);
  const score = Number.isFinite(destructionScore) ? destructionScore : 0;
  if (score >= target * 1.5 && objectivesDone === 3) return 3;
  if (score >= target) return 2;
  if (score >= target * 0.6 || objectivesDone >= 2) return 1;
  return 0;
}
