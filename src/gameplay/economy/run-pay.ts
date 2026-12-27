// [SW:ARCH:RUN_PAY]
// What a run pays in MOO-LAH, as pure functions. The game asks these for the
// answer through __SW_ECONOMY__; nothing here is a copy of anything.
//
// Pay used to be a share of the raw score: points / 320 while playing, and
// points / 300 again on the results page. Scores then grew. In December 2026 a
// bot that wandered at random made 60,000 in Lincoln and one that played well
// made 150,000, pay went up with them, and the whole shelf was gone in six runs.
// Two rules keep that from coming back:
//
//   1. Damage pays on a curve. Each point is worth a little less than the one
//      before, so a run that scores three times as much pays about twice as much,
//      and nothing added to the game later can turn one county into a mint.
//   2. The rest is for playing well, and scales with how hard the county is: the
//      grade, the bonus goals, and a one-time payment for every NEW star. Moving
//      on to the next county pays better than flattening this one again.
//
// Prices are in moolah-system.ts. The two are one decision: run-pay.test.ts plays
// the measured runs against the shelf and fails if it empties too fast or too slow.
import { DEFAULT_SCORE_TARGET } from './economy-system.ts';

export const RUN_PAY = Object.freeze({
  /** MOO-LAH for the damage in a 100,000-point run. */
  perHundredThousand: 160,
  /** Below 1, which is what makes each further point worth less. */
  curve: 0.6,
  grade: Object.freeze({ F: 0, C: 10, B: 25, A: 50, 'S+': 90, 'UDDER CHAOS': 90 }) as Readonly<Record<string, number>>,
  bonusGoal: 15,
  /** First, second and third star in a county, paid once each, ever. */
  newStar: Object.freeze([75, 125, 200]),
  /** Turning up is worth something. */
  least: 25,
});

export interface RunPayInput {
  readonly destructionScore: number;
  /** The active county's score target. Harder counties pay their extras better. */
  readonly scoreTarget: number;
  readonly grade: string;
  readonly bonusGoals: number;
  /** Stars held in this county before the run, and after it. */
  readonly starsBefore: number;
  readonly starsNow: number;
}

export interface RunPay {
  readonly damage: number;
  readonly grade: number;
  readonly goals: number;
  readonly stars: number;
  readonly total: number;
}

const finite = (value: number, fallback = 0): number => (Number.isFinite(value) ? value : fallback);

/** Damage pay for a score so far. Never falls as the score climbs, so it can be paid out live. */
export function damagePay(destructionScore: number): number {
  const score = Math.max(0, finite(destructionScore));
  return Math.floor(RUN_PAY.perHundredThousand * Math.pow(score / 100_000, RUN_PAY.curve));
}

/** 1 in the first county, rising with the target to at most 2. */
export function countyPayScale(scoreTarget: number): number {
  const target = finite(scoreTarget, DEFAULT_SCORE_TARGET);
  return Math.min(2, Math.max(1, Math.sqrt(Math.max(1, target) / DEFAULT_SCORE_TARGET)));
}

/** What the stars gained on this run pay. Zero for stars already held. */
export function newStarPay(starsBefore: number, starsNow: number, scoreTarget: number): number {
  const from = Math.max(0, Math.floor(finite(starsBefore)));
  const to = Math.min(RUN_PAY.newStar.length, Math.floor(finite(starsNow)));
  let pay = 0;
  for (let star = from; star < to; star += 1) pay += RUN_PAY.newStar[star] ?? 0;
  // To the nearest five: it is printed in the paper.
  return Math.round((pay * countyPayScale(scoreTarget)) / 5) * 5;
}

export function resolveRunPay(input: RunPayInput): RunPay {
  const scale = countyPayScale(input.scoreTarget);
  const damage = damagePay(input.destructionScore);
  const grade = Math.round((RUN_PAY.grade[input.grade] ?? 0) * scale);
  const goals = Math.round(Math.max(0, finite(input.bonusGoals)) * RUN_PAY.bonusGoal * scale);
  const stars = newStarPay(input.starsBefore, input.starsNow, input.scoreTarget);
  return Object.freeze({ damage, grade, goals, stars, total: Math.max(RUN_PAY.least, damage + grade + goals + stars) });
}
