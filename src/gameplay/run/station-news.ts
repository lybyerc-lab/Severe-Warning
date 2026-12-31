// [SW:ARCH:STATION_NEWS]
// What the bulletin on the start screen has to say to this player: one bulletin, however many
// updates went by while they were away.
//
// Pure: no DOM, no storage. The stories themselves are in the game, under [SW:UI:BULLETIN].

/** A story's id is its date and a letter, "2026-12-31b", so that ids sort by age. */
export interface Story { id: string; headline: string }

export interface Bulletin<T extends Story> {
  /** The newest story. It gets the clip. */
  lead: T;
  /** Older ones that were missed, newest first, no more than `most`. */
  others: T[];
}

/**
 * `seen` is the id of the newest story this player has been shown, or null if they never were.
 * Someone who has not played before gets no bulletin, because all of it is news to them; someone
 * who played before there were bulletins has missed everything on the list.
 */
export function missedNews<T extends Story>(stories: readonly T[], seen: string | null, played: boolean, most = 3): Bulletin<T> | null {
  if (!seen && !played) return null;
  const missed = stories.filter((story) => !seen || story.id > seen).sort((a, b) => (a.id < b.id ? 1 : -1));
  const [lead, ...older] = missed;
  return lead ? { lead, others: older.slice(0, most) } : null;
}
