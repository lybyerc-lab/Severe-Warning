// [SW:ARCH:ECONOMY_SYSTEM] tests
// Run with `npm test` (node:test + type stripping, no extra dependencies).
//
// These lock the tuning AND the specific failures that got here. Before this
// file existed, the only checks over this logic were string matches against the
// source, which stayed green while every threshold drifted ten-fold out of scale.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  EF_LADDER,
  EF_PROMOTION_DWELL_SECONDS,
  SIZE_NEEDED,
  STAGE_FLOOR,
  efRungRank,
  efScoreThreshold,
  growthToward,
  resolveEfRating,
  resolveGrade,
  resolveStars,
  sizeNeeded,
  stepEfRating,
} from './economy-system.ts';

// What each county pays for the same wreckage, which is what growth goes by.
const LINCOLN = 1;
const PRAIRIE = 1.1;
const FINALE = 1.25;
// What a county asks for in stars and grades, which is a different number.
const PRAIRIE_STARS = 65_000;
const FINALE_STARS = 105_000;

describe('EF ladder', () => {
  test('thresholds scale with what the county pays, not with its star target', () => {
    assert.equal(efScoreThreshold('ef3', LINCOLN), 16_000);
    assert.equal(efScoreThreshold('ef5', LINCOLN), 75_000);
    assert.equal(efScoreThreshold('ef5', FINALE), 93_750);
    assert.equal(efScoreThreshold('ef4', PRAIRIE), 41_800);
  });

  test('rungs are strictly increasing', () => {
    const rungs = Object.keys(EF_LADDER) as (keyof typeof EF_LADDER)[];
    for (let i = 1; i < rungs.length; i++) {
      assert.ok(
        efScoreThreshold(rungs[i]!, PRAIRIE) > efScoreThreshold(rungs[i - 1]!, PRAIRIE),
        `${rungs[i]} must sit above ${rungs[i - 1]}`,
      );
    }
  });

  test('REGRESSION: no district holds a storm down', () => {
    // Stage 1 used to cap at EF-2 and stage 2 at EF-4, with score gates so low
    // that the caps did all the work: thirty measured runs, weak to strong, every
    // one EF-3 at 65s and EF-5 at 125s. Growth has to answer to wrecking things.
    for (const stage of [1, 2, 3] as const) {
      assert.equal(resolveEfRating(stage, efScoreThreshold('ef5', LINCOLN), LINCOLN).badge, 'EF-5', `stage ${stage}`);
    }
  });

  test('REGRESSION: opening a district does not hand out its size', () => {
    assert.equal(resolveEfRating(1, 0, PRAIRIE).badge, 'EF-0');
    assert.equal(resolveEfRating(2, 0, PRAIRIE).badge, 'EF-1', 'a small push, not a promotion');
    assert.equal(resolveEfRating(3, 0, PRAIRIE).badge, 'EF-3', 'the finale floor');
    assert.equal(resolveEfRating(3, efScoreThreshold('ef5', PRAIRIE) - 1, PRAIRIE).badge, 'EF-4', 'never EF-5 for free');
  });

  test('the finale floor is big enough for everything in the finale', () => {
    // The fair rides used to open to every storm in the last minute. Whoever is
    // still small by then must not lose them.
    assert.ok(STAGE_FLOOR[3] >= Math.max(...Object.values(SIZE_NEEDED)));
  });

  test('a rung is earned exactly at its threshold, not a point before', () => {
    const t = efScoreThreshold('ef4', PRAIRIE);
    assert.equal(resolveEfRating(1, t, PRAIRIE).badge, 'EF-4');
    assert.equal(resolveEfRating(1, t - 1, PRAIRIE).badge, 'EF-3');
  });

  test('multiplier and funnel scale rise together with the badge', () => {
    const climb = [0, 1_000, 5_000, 20_000, 40_000, 90_000].map(score => resolveEfRating(1, score, LINCOLN));
    assert.deepEqual(climb.map(rating => rating.badge), ['EF-0', 'EF-1', 'EF-2', 'EF-3', 'EF-4', 'EF-5']);
    for (let i = 1; i < climb.length; i++) {
      assert.ok(climb[i]!.multiplier > climb[i - 1]!.multiplier);
      assert.ok(climb[i]!.funnelScale > climb[i - 1]!.funnelScale);
    }
  });

  test('a missing or nonsense rate falls back rather than opening everything', () => {
    assert.equal(efScoreThreshold('ef5', 0), 75_000);
    assert.equal(efScoreThreshold('ef5', Number.NaN), 75_000);
    assert.equal(resolveEfRating(1, Number.NaN, PRAIRIE).badge, 'EF-0');
  });
});

describe('what a small storm cannot break', () => {
  test('two steps: signs at EF-2, the big stuff at EF-3', () => {
    assert.equal(sizeNeeded('billboard'), 2);
    assert.equal(sizeNeeded('ferris'), 3);
    assert.equal(sizeNeeded('landmark'), 3);
    assert.deepEqual([...new Set(Object.values(SIZE_NEEDED))].sort(), [2, 3]);
  });

  test('everything else can be taken from the first second', () => {
    for (const kind of ['mailbox', 'flamingo', 'porta', 'carts', 'toString', '']) assert.equal(sizeNeeded(kind), 0, kind);
  });
});

describe('the growth meter', () => {
  test('runs from one size to the next and says how far is left', () => {
    assert.deepEqual(growthToward('EF-0', 450, LINCOLN), { rank: 0, next: 1, fill: 0.5, togo: 450 });
    const half = growthToward('EF-2', 10_250, LINCOLN);
    assert.equal(half.next, 3);
    assert.equal(half.fill, 0.5);
    assert.equal(half.togo, 5_750);
  });

  test('is full and has nowhere to go at EF-5', () => {
    assert.deepEqual(growthToward('EF-5', 200_000, LINCOLN), { rank: 5, next: null, fill: 1, togo: 0 });
  });

  test('still moves for a storm that a district lifted above what it earned', () => {
    const early = growthToward('EF-3', 3_800, LINCOLN), later = growthToward('EF-3', 7_600, LINCOLN);
    assert.ok(early.fill > 0 && later.fill > early.fill, 'wrecking things moves the bar');
  });

  test('sits at full while a skipped rung is being shown', () => {
    assert.equal(growthToward('EF-1', 60_000, LINCOLN).fill, 1);
  });

  test('survives nonsense', () => {
    assert.deepEqual(growthToward('', Number.NaN, 0), { rank: 0, next: 1, fill: 0, togo: 900 });
  });
});

describe('walking the ladder', () => {
  const dwell = EF_PROMOTION_DWELL_SECONDS;

  test('REGRESSION: the badge goes EF-2 -> EF-4 without ever showing EF-3', () => {
    // Reported from play on 2026-08-29: "the tornado never hits EF-3, it goes
    // from 2 to 4." District ceilings did it then. A chain reaction paying for two
    // rungs in one frame still could, and nothing in resolveEfRating requires the
    // climb to be walked.
    const past4 = efScoreThreshold('ef4', LINCOLN) + 1;
    assert.equal(resolveEfRating(2, past4, LINCOLN).badge, 'EF-4', 'EF-3 is skipped');
    // The stepper is what closes it: EF-3 is shown first.
    const earned = resolveEfRating(2, past4, LINCOLN);
    const shown = stepEfRating('EF-2', earned, 10);
    assert.equal(shown.badge, 'EF-3', 'the skipped rung is displayed');
    assert.equal(stepEfRating('EF-3', earned, dwell).badge, 'EF-4', 'then the climb continues');
    assert.equal(stepEfRating('EF-3', earned, dwell - 0.01).badge, 'EF-3', 'and not before');
  });

  test('the skipped rung is held for the dwell, not for a frame', () => {
    const earned = resolveEfRating(3, 10_000_000, LINCOLN);
    assert.equal(earned.badge, 'EF-5');
    assert.equal(stepEfRating('EF-3', earned, 0).badge, 'EF-3', 'held immediately after promoting');
    assert.equal(stepEfRating('EF-3', earned, dwell - 0.01).badge, 'EF-3', 'still held a frame short');
    assert.equal(stepEfRating('EF-3', earned, dwell).badge, 'EF-4', 'and released exactly on it');
  });

  test('multiplier and funnel scale follow the badge that is shown', () => {
    // A ticker reading EF-3 while a 2.8x multiplier is paid would be its own bug.
    const earned = resolveEfRating(2, efScoreThreshold('ef4', LINCOLN), LINCOLN);
    const shown = stepEfRating('EF-2', earned, 10);
    const ef3 = resolveEfRating(3, efScoreThreshold('ef3', LINCOLN), LINCOLN);
    assert.equal(shown.multiplier, ef3.multiplier);
    assert.equal(shown.funnelScale, ef3.funnelScale);
  });

  test('a rung earned in normal play is not delayed', () => {
    // Rungs are tens of seconds apart in a real run, so the limit never binds.
    const earned = resolveEfRating(3, efScoreThreshold('ef5', LINCOLN), LINCOLN);
    assert.equal(stepEfRating('EF-4', earned, 30).badge, 'EF-5');
  });

  test('REGRESSION: the LAST rung of a climb is rate-limited too', () => {
    // An earlier version exempted single-rung promotions. That made the step
    // EF-3 -> EF-4 exempt the moment the ladder had reached EF-3, so the
    // skipped rung was displayed for one frame. Live probe, 2026-08-29:
    // EF-2 at t=4.22s -> EF-4 at t=5.72s, with EF-3 never sampled.
    const earned = resolveEfRating(2, efScoreThreshold('ef4', LINCOLN) + 1, LINCOLN);
    assert.equal(earned.badge, 'EF-4');
    assert.equal(stepEfRating('EF-3', earned, 0).badge, 'EF-3', 'not on the next frame');
    assert.equal(stepEfRating('EF-3', earned, dwell - 0.01).badge, 'EF-3');
    assert.equal(stepEfRating('EF-3', earned, dwell).badge, 'EF-4', 'only after the dwell');
  });

  test('demotions are immediate, only promotions are stepped', () => {
    const earned = resolveEfRating(2, 0, LINCOLN);
    assert.equal(earned.badge, 'EF-1');
    assert.equal(stepEfRating('EF-4', earned, 0).badge, 'EF-1');
  });

  test('an unreadable or absent badge shows what was earned', () => {
    const earned = resolveEfRating(3, 10_000_000, LINCOLN);
    assert.equal(stepEfRating('', earned, 0).badge, 'EF-5');
    assert.equal(stepEfRating('EF-?', earned, 0).badge, 'EF-5');
  });

  test('every rung is displayed on the way up, whatever the score curve', () => {
    // Drive the stepper the way the game does -- resolve, step, repeat -- for a
    // run that outruns the ladder completely, and assert the displayed sequence
    // never gains more than one rung at a time and misses none.
    let shown = 'EF-0';
    let held = 0;
    const seen: string[] = [shown];
    for (let frame = 0; frame < 1_800; frame++) {
      const seconds = frame / 60;
      const stage: 1 | 2 | 3 = seconds < 6 ? 1 : seconds < 12 ? 2 : 3;
      // Scores far above every gate from the first frame: the worst case.
      const next = stepEfRating(shown, resolveEfRating(stage, 10_000_000, LINCOLN), held);
      held = next.badge === shown ? held + 1 / 60 : 0;
      if (next.badge !== shown) seen.push(next.badge);
      shown = next.badge;
    }
    assert.deepEqual(seen, ['EF-0', 'EF-1', 'EF-2', 'EF-3', 'EF-4', 'EF-5']);
  });

  test('efRungRank orders the rungs and rejects everything else', () => {
    assert.equal(efRungRank('EF-0'), 0);
    assert.equal(efRungRank('EF-5'), 5);
    assert.ok(efRungRank('EF-4') > efRungRank('EF-3'));
    assert.equal(efRungRank('EF-9'), -1, 'out of range');
    assert.equal(efRungRank('nonsense'), -1);
  });
});

describe('grade curve', () => {
  const grade = (objectivesDone: number, contentObjectiveDone: boolean, destructionScore: number) =>
    resolveGrade({ objectivesDone, contentObjectiveDone, destructionScore, scoreTarget: PRAIRIE_STARS });

  test('REGRESSION: a huge score with no content objective cannot reach A', () => {
    // The device run that exposed this scored 149,669 with LANDMARKS 0/2 and was
    // graded A purely on score thresholds that a good run cleared in a minute.
    assert.equal(grade(2, false, 149_669), 'B');
    assert.equal(grade(2, false, 10_000_000), 'B');
  });

  test('the content objective plus the target earns an A', () => {
    assert.equal(grade(3, true, PRAIRIE_STARS), 'A');
    assert.equal(grade(3, true, PRAIRIE_STARS - 1), 'B', 'one point short of target is not an A');
  });

  test('S+ needs every objective and half again the target', () => {
    assert.equal(grade(3, true, PRAIRIE_STARS * 1.5), 'S+');
    assert.equal(grade(2, true, PRAIRIE_STARS * 1.5), 'A', 'objectives missing, so not S+');
  });

  test('lower grades step down cleanly', () => {
    assert.equal(grade(1, false, PRAIRIE_STARS * 0.4), 'B');
    assert.equal(grade(0, false, PRAIRIE_STARS * 0.4), 'C', 'no objective earned, so no B');
    assert.equal(grade(0, false, PRAIRIE_STARS * 0.1), 'C');
    assert.equal(grade(0, false, PRAIRIE_STARS * 0.1 - 1), 'F');
  });

  test('grades never invert as score rises', () => {
    const order: Record<string, number> = { F: 0, C: 1, B: 2, A: 3, 'S+': 4 };
    let previous = 0;
    for (let score = 0; score <= PRAIRIE_STARS * 2; score += PRAIRIE_STARS / 40) {
      const rank = order[grade(3, true, score)]!;
      assert.ok(rank >= previous, `grade fell at score ${score}`);
      previous = rank;
    }
  });
});

describe('campaign stars', () => {
  test('two completed objectives always clear the county', () => {
    // Load-bearing: this is why a mis-tuned score target cannot hard-block the
    // campaign. A player who does the work still advances.
    assert.equal(resolveStars(0, FINALE_STARS, 2), 1);
  });

  test('three stars need every objective as well as the score', () => {
    assert.equal(resolveStars(FINALE_STARS * 1.5, FINALE_STARS, 3), 3);
    assert.equal(resolveStars(FINALE_STARS * 1.5, FINALE_STARS, 2), 2, 'score alone is not three stars');
  });

  test('star bands follow the target', () => {
    assert.equal(resolveStars(FINALE_STARS, FINALE_STARS, 0), 2);
    assert.equal(resolveStars(FINALE_STARS * 0.6, FINALE_STARS, 0), 1);
    assert.equal(resolveStars(FINALE_STARS * 0.6 - 1, FINALE_STARS, 0), 0);
  });

  test('the device run lands where the tuning intends', () => {
    // 149,669 at Prairie Junction with 1 of 3 objectives: two stars, and the
    // finale still has something left to earn.
    assert.equal(resolveStars(149_669, PRAIRIE_STARS, 1), 2);
    assert.equal(resolveStars(149_669, FINALE_STARS, 1), 2);
  });
});
