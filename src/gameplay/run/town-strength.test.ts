import assert from 'node:assert/strict';
import test from 'node:test';
import { TOWN, hitOn, strengthMet, sweepPoints, townStrength, worthOf } from './town-strength.ts';

test('a small town is brought up to strength', () => {
  const { health, points } = townStrength(14_055, 10_360); // Prairie Junction
  assert.ok(Math.abs(14_055 * health - TOWN.health) < 1);
  assert.ok(Math.abs(10_360 * points - TOWN.points) < 1);
});

test('health goes up by more than points do, so a run has more to find', () => {
  for (const [h, p] of [[13_375, 9_070], [14_055, 10_360], [15_310, 11_145], [19_595, 11_985], [25_385, 14_423]] as const) {
    const by = townStrength(h, p);
    assert.ok(by.health > by.points, `${h} health, ${p} points`);
  }
});

test('a town that holds enough already is left alone', () => {
  assert.deepEqual({ ...townStrength(TOWN.health + 1, TOWN.points + 1) }, { health: 1, points: 1 });
});

test('nothing is made absurd, and a town that cannot be added up is not touched', () => {
  assert.equal(townStrength(100, 100).health, TOWN.toughest);
  assert.equal(townStrength(100, 100).points, TOWN.richest);
  for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) assert.deepEqual({ ...townStrength(bad, bad) }, { health: 1, points: 1 });
});

const SIZES = [1, 1.25, 1.6, 2.2, 2.8, 3.8]; // EF-0 to EF-5

test('a small storm meets the town as it was drawn, and a big one meets all of it', () => {
  const by = townStrength(13_375, 9_070); // Lincoln
  for (const size of SIZES.slice(0, 2)) {
    assert.equal(strengthMet(size), 0);
    assert.ok(Math.abs(hitOn(size, by.health) - by.health) < 1e-9, 'as many hits to bring down as before');
    assert.ok(Math.abs(worthOf(size, by.points) * by.points - 1) < 1e-9, 'and worth what it was');
  }
  assert.equal(hitOn(3.8, by.health), 1);
  assert.equal(worthOf(3.8, by.points), 1);
});

test('growing always makes a storm quicker at it, in the weakest town and the strongest', () => {
  for (const health of [1, 1.2, 1.6, TOWN.toughest]) {
    const speed = SIZES.map(size => size * hitOn(size, health) / health);
    speed.forEach((s, i) => { if (i) assert.ok(s > speed[i - 1]!, `EF-${i} at ${health}: ${speed.map(v => v.toFixed(2))}`); });
  }
});

test('a size that is not a number is a small storm', () => {
  assert.equal(strengthMet(Number.NaN), 0);
  assert.equal(strengthMet(-4), 0);
  assert.equal(strengthMet(99), 1);
});

test('a clean sweep pays more the sooner it comes', () => {
  assert.ok(sweepPoints(41) > sweepPoints(10));
  assert.equal(sweepPoints(0), 1_000);
  assert.equal(sweepPoints(Number.NaN), 1_000);
  assert.equal(sweepPoints(-3), 1_000);
});
