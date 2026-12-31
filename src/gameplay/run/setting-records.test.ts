import assert from 'node:assert/strict';
import test from 'node:test';
import { perSetting } from './setting-records.ts';

test('a score from before there was a setting is kept, under 3 times', () => {
  assert.deepEqual(perSetting(undefined, 51234), { off: 0, once: 0, thrice: 51234 });
  assert.deepEqual(perSetting({}, 51234), { off: 0, once: 0, thrice: 51234 });
});

test('each setting has its own, and none of them moves', () => {
  const bests = { off: 115000, once: 134000, thrice: 0 };
  assert.deepEqual(perSetting(bests, 134000), bests);
});

test('a higher score that no setting can account for is still not lost', () => {
  assert.deepEqual(perSetting({ once: 40000 }, 90000), { off: 0, once: 40000, thrice: 90000 });
});

test('for the quickest clear, less is better', () => {
  assert.deepEqual(perSetting(undefined, 118, true), { off: 0, once: 0, thrice: 118 });
  assert.deepEqual(perSetting({ off: 118, once: 131 }, 118, true), { off: 118, once: 131, thrice: 0 });
  assert.deepEqual(perSetting({ once: 131 }, 118, true), { off: 0, once: 131, thrice: 118 });
});

test('rubbish in a save is nothing on record', () => {
  for (const rubbish of [null, 'x', 7, { off: 'x', once: -3, thrice: Number.NaN }]) {
    assert.deepEqual(perSetting(rubbish, undefined), { off: 0, once: 0, thrice: 0 });
  }
});
