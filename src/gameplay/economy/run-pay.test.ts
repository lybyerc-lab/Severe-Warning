import test from 'node:test';
import assert from 'node:assert/strict';
import { RUN_PAY, countyPayScale, damagePay, newStarPay, resolveRunPay, type RunPayInput } from './run-pay.ts';
import { MOOLAH_SKINS, MOOLAH_UPGRADES } from './moolah-system.ts';

const run = (over: Partial<RunPayInput> = {}): RunPayInput => ({
  destructionScore: 100_000, scoreTarget: 45_000, grade: 'B', bonusGoals: 1, starsBefore: 3, starsNow: 3, ...over,
});

test('damage pay climbs with the score and never falls, so it can be paid live', () => {
  let last = -1;
  for (let score = 0; score <= 600_000; score += 250) {
    const pay = damagePay(score);
    assert.ok(Number.isInteger(pay) && pay >= last, `at ${score}`);
    last = pay;
  }
  assert.equal(damagePay(0), 0);
  assert.equal(damagePay(Number.NaN), 0);
  assert.equal(damagePay(-5), 0);
});

test('three times the score pays about twice as much, not three times', () => {
  const ratio = damagePay(180_000) / damagePay(60_000);
  assert.ok(ratio > 1.7 && ratio < 2.1, String(ratio));
});

test('a star pays once, and only the new ones', () => {
  assert.equal(newStarPay(0, 3, 45_000), 75 + 125 + 200);
  assert.equal(newStarPay(1, 2, 45_000), 125);
  assert.equal(newStarPay(2, 2, 45_000), 0);
  assert.equal(newStarPay(3, 1, 45_000), 0, 'a worse run takes nothing back');
});

test('a harder county pays its extras better, up to double', () => {
  assert.equal(countyPayScale(45_000), 1);
  assert.equal(countyPayScale(10_000), 1);
  assert.ok(countyPayScale(105_000) > 1.5);
  assert.equal(countyPayScale(1_000_000), 2);
  const near = resolveRunPay(run({ grade: 'A' }));
  const far = resolveRunPay(run({ grade: 'A', scoreTarget: 150_000 }));
  assert.equal(near.damage, far.damage);
  assert.ok(far.grade > near.grade && far.goals > near.goals);
});

test('playing better pays more, and a washout still pays something', () => {
  const grades = ['F', 'C', 'B', 'A', 'S+'].map(grade => resolveRunPay(run({ grade })).total);
  assert.deepEqual(grades, [...grades].sort((a, b) => a - b));
  assert.equal(resolveRunPay(run({ destructionScore: 40, grade: 'F', bonusGoals: 0 })).total, RUN_PAY.least);
});

// [SW:GAMEPLAY:ECONOMY_RUNWAY] Whole Lincoln runs measured on 2026-12-27 by bots:
// one chases the nearest thing and presses a button every four seconds, one picks
// its targets and presses everything the moment it is ready.
const MEASURED = {
  steady: [
    { destructionScore: 128_637, grade: 'B', bonusGoals: 1, starsNow: 2 },
    { destructionScore: 109_706, grade: 'B', bonusGoals: 0, starsNow: 2 },
  ],
  sharp: [
    { destructionScore: 142_245, grade: 'S+', bonusGoals: 2, starsNow: 3 },
    { destructionScore: 153_822, grade: 'S+', bonusGoals: 2, starsNow: 3 },
  ],
};

/** The run on which each thing on the shelf is bought, cheapest first, replaying Lincoln only. */
function shelfPace(runs: typeof MEASURED.steady): number[] {
  const prices = [...Object.values(MOOLAH_UPGRADES), ...Object.values(MOOLAH_SKINS)]
    .map(item => item.cost).filter(cost => cost > 0).sort((a, b) => a - b);
  const bought: number[] = [];
  let bank = 0;
  let held = 0;
  for (let n = 0; bought.length < prices.length && n < 500; n += 1) {
    const played = runs[n % runs.length]!;
    bank += resolveRunPay({ ...played, scoreTarget: 45_000, starsBefore: held }).total;
    held = Math.max(held, played.starsNow);
    while (bought.length < prices.length && bank >= prices[bought.length]!) {
      bank -= prices[bought.length]!;
      bought.push(n + 1);
    }
  }
  return bought;
}

test('the shelf lasts: something early, everything much later', () => {
  const sharp = shelfPace(MEASURED.sharp);
  const steady = shelfPace(MEASURED.steady);
  assert.ok(sharp[0]! <= 1, `a sharp first run buys something: ${sharp}`);
  assert.ok(steady[0]! <= 2, `two steady runs buy something: ${steady}`);
  assert.ok(sharp.at(-1)! >= 30 && sharp.at(-1)! <= 55, `sharp: ${sharp}`);
  assert.ok(steady.at(-1)! >= 45 && steady.at(-1)! <= 80, `steady: ${steady}`);
});
