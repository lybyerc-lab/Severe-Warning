// [SW:ARCH:SETTING_RECORDS]
// Three upgrades a run are worth about two and a half times the score of none, so a best
// score is only worth chasing on the UPGRADES setting it was made on. One is kept for each.
//
// Pure: no DOM, no storage. The game asks what is on record and writes back what it gets.
import type { PICK_PLANS } from './storm-picks.ts';

export type PickPlan = keyof typeof PICK_PLANS;
export type PerSetting = Record<PickPlan, number>;

const clean = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;

/**
 * What is on record for each setting, 0 where there is nothing.
 *
 * `overall` is the single record that used to be kept. If no setting can account for it, it is
 * from before there was a setting and goes under 3 times: that is how the game was played then,
 * and an old score is easily beaten there, where under Off it might never be. `least` is for
 * records where less is better, such as the seconds it took to clear a county.
 */
export function perSetting(saved: unknown, overall: unknown, least = false): PerSetting {
  const raw = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const all: PerSetting = { off: clean(raw.off), once: clean(raw.once), thrice: clean(raw.thrice) };
  const known = Object.values(all).filter(Boolean);
  const old = clean(overall);
  const claimed = known.some((record) => (least ? record <= old : record >= old));
  if (old && !claimed) all.thrice = old;
  return all;
}
