import assert from 'node:assert/strict';
import test from 'node:test';
import { PICK, PICK_PLANS, STORM_PICKS, cartStep, dealPicks, glassSize, mealSize } from './storm-picks.ts';

const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('a deal is three different picks that have not been taken', () => {
  for (let seed = 1; seed < 400; seed++) {
    const roll = dice(seed);
    const taken: string[] = [];
    for (let choice = 0; choice < 3; choice++) {
      const deal = dealPicks(taken, roll);
      assert.equal(new Set(deal).size, 3);
      assert.ok(deal.every((key) => STORM_PICKS[key] && !taken.includes(key)));
      taken.push(deal[0]!);
    }
  }
});

test('off is off, once is for the biggest storm, and three is three', () => {
  assert.deepEqual([PICK_PLANS.off, PICK_PLANS.once, PICK_PLANS.thrice], [[], [5], [1, 3, 4]]);
  assert.ok(PICK.onceBySeconds >= PICK.leastSeconds + 30, 'the last call leaves time to enjoy it');
});

test('a deal is never all catches while there is anything else to offer', () => {
  for (let seed = 1; seed < 400; seed++) {
    assert.ok(dealPicks(['cattleDrive', 'caffeinated'], dice(seed)).some((key) => !STORM_PICKS[key].catch));
  }
});

test('every pick turns up, and two left over is not a choice', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed < 400; seed++) dealPicks([], dice(seed * 7919)).forEach((key) => seen.add(key));
  assert.equal(seen.size, Object.keys(STORM_PICKS).length);
  assert.deepEqual(dealPicks(Object.keys(STORM_PICKS).slice(2), Math.random), []);
});

test('the glass funnel holds while it is hitting, shrinks when it is not, and never vanishes', () => {
  assert.equal(glassSize(1, 0, 1), 1);
  assert.equal(glassSize(1, PICK.glassGrace, 1), 1);
  assert.ok(glassSize(1, 3, 1) < 1);
  assert.equal(glassSize(PICK.glassLeast, 60, 5), PICK.glassLeast);
  assert.ok(glassSize(0.5, 0, 0.5) - 0.5 > 0.5 - glassSize(0.5, 3, 0.5));
});

test('the cart is slow to start, coasts after, and never beats its own top speed', () => {
  let v = { x: 0, z: 0 };
  v = cartStep(v, { x: 65, z: 0 }, 0, 0.1);
  assert.ok(v.x > 0 && v.x < 30);
  for (let i = 0; i < 600; i++) { v = cartStep(v, { x: 65, z: 0 }, i / 60, 1 / 60); assert.ok(Math.hypot(v.x, v.z) <= 65.001); }
  assert.ok(v.x > 58);
  for (let i = 0; i < 30; i++) v = cartStep(v, { x: 0, z: 0 }, i / 60, 1 / 60);
  assert.ok(Math.hypot(v.x, v.z) > 20, 'half a second after letting go it is still rolling');
});

test('the meal climbs while you eat, stops at triple, and is on the floor the moment you do not', () => {
  let size = 1;
  for (let i = 0; i < 60 * 5; i++) size = mealSize(size, 0.2, 1 / 60);
  assert.ok(size > 1.5 && size < 1.8);
  for (let i = 0; i < 60 * 30; i++) size = mealSize(size, 0.2, 1 / 60);
  assert.equal(size, PICK.mealMost);
  assert.equal(mealSize(size, PICK.mealGrace + 0.01, 1 / 60), 1);
});
