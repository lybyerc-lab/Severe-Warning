// [SW:ARCH:STORM_PICKS]
// The mid-round choice: the storm grows, the paper puts out an extra, and the player
// picks one of three headlines that holds for the rest of the run.
//
// Every one of these has to be something you can see happen. "+10% damage" is not a
// headline. Nothing here is sold in the shop, and nothing the shop sells is here.
//
// Pure: no THREE, no DOM, no globals. The game deals from this and asks it what a
// pick does to a number; what a pick looks like is in [SW:GAMEPLAY:STORM_PICKS].

export type StormPick =
  | 'cattleDrive' | 'caffeinated' | 'insuranceFraud' | 'glassFunnel' | 'overtime' | 'tinyTerror'
  | 'returnToSender' | 'gasStationSushi' | 'trailerMagnet' | 'comboMeal' | 'rubberCounty';

export interface StormPickCard {
  readonly name: string;
  /** All the player gets to read, mid-storm. Two short sentences at most. */
  readonly line: string;
  /** Gives with one hand. A deal is never three of these if it can be helped. */
  readonly catch: boolean;
}

export const STORM_PICKS: Readonly<Record<StormPick, StormPickCard>> = Object.freeze({
  cattleDrive: { name: 'Cattle Drive', line: 'Nearby cows orbit you as wrecking balls.', catch: false },
  caffeinated: { name: 'Caffeinated', line: 'Much faster. Steers like a shopping cart.', catch: false },
  insuranceFraud: { name: 'Insurance Fraud', line: 'Damage it, leave, come back. Stamped buildings pay double.', catch: false },
  glassFunnel: { name: 'Glass Funnel', line: 'Double destruction. Stop hitting things and you shrink.', catch: true },
  overtime: { name: 'Overtime', line: '30 more seconds. Contractors rebuild, fast, and bill you.', catch: true },
  tinyTerror: { name: 'Tiny Terror', line: 'You shrink to half size. Everything pays triple.', catch: true },
  returnToSender: { name: 'Return to Sender', line: 'What you wreck is mailed to the tallest building nearby.', catch: false },
  gasStationSushi: { name: 'Gas Station Sushi', line: 'Cars you swallow explode where they land.', catch: false },
  trailerMagnet: { name: 'Trailer Magnet', line: 'Trailers slide in from all over. Nothing stops them.', catch: false },
  comboMeal: { name: 'Combo Meal', line: 'Keep wrecking and pay climbs to triple. Pause and you drop it.', catch: true },
  rubberCounty: { name: 'Rubber County', line: 'What you wreck bounces off, and hits more things.', catch: false },
});

/**
 * Which sizes bring a choice, by the player's own setting. It used to be EF-1, EF-3 and EF-4
 * for everybody, and players said the paper stopped them too often. Once, for the biggest
 * storm there is, is what a new player gets.
 */
export const PICK_PLANS: Readonly<Record<'off' | 'once' | 'thrice', readonly number[]>> = Object.freeze({
  off: Object.freeze([]),
  once: Object.freeze([5]),
  thrice: Object.freeze([1, 3, 4]),
});

export const PICK = Object.freeze({
  /** Not worth stopping the storm for less than this. */
  leastSeconds: 12,
  /** On "1 time", a storm still short of EF-5 with this long left is asked anyway. A casual player hardly ever gets that big. */
  onceBySeconds: 60,
  /** Somebody quick reaches EF-1 in three seconds. Let them get hold of the stick first. */
  firstSeconds: 10,
  tinySize: 0.5,
  /** How far it reaches shrinks by less than how big it looks, or it could not touch both sides of a street. */
  tinyReach: 0.55,
  /** And it hits like something half the size. Without this it was worth two and a half of any other pick. */
  tinyHits: 0.8,
  tinyPays: 3,
  glassHits: 2,
  /** Seconds without a hit before the glass starts to go, and how small it can get. */
  glassGrace: 0.9,
  glassLeast: 0.45,
  /** How long a building has to have been damaged before the claim goes through. */
  claimSeconds: 2,
  claimPays: 2,
  overtimeSeconds: 30,
  /** What a rebuild costs each time the contractors get to send the bill, before the county's multiplier. */
  invoice: 100,
  invoiceSeconds: 12,
  /** Crews at work at once while the town is still standing. */
  crews: 5,
  cartSpeed: 1.55,
  /** Seconds between parcels, and how far away the lucky building can be. */
  mailSeconds: 1.6,
  /** Postage: what each delivery pays, on top of whatever it knocked down. */
  mailPoints: 120,
  mailReach: 150,
  /** What a car full of sushi does to whatever it lands on, and how far off it can still be felt. */
  sushiHits: 190,
  sushiReach: 24,
  /** How much further it reaches for a car than anything else. */
  sushiAppetite: 1.9,
  trailers: 5,
  trailerHits: 70,
  trailerPoints: 45,
  mealMost: 3,
  /** Seconds without a hit before lunch is on the floor. */
  mealGrace: 1.5,
  /** Rubber: how many can be bouncing at once (phones), how many bounces each, seconds between new ones, and what a landing does. */
  rubberMost: 5,
  rubberBounces: 6,
  rubberSeconds: 0.5,
  rubberReach: 15,
  rubberHits: 90,
  rubberPoints: 25,
  /** Seconds between one caught cow being let go and the next. */
  rubberCows: 1.6,
  /** With sushi about, a car that has gone is replaced by another after this long. */
  trafficSeconds: 4,
});

/** Three to choose from, none taken already. Fewer than three left is not a choice, so it deals nothing. */
export function dealPicks(taken: readonly string[], roll: () => number): StormPick[] {
  const left = (Object.keys(STORM_PICKS) as StormPick[]).filter((key) => !taken.includes(key));
  if (left.length < 3) return [];
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(roll() * (i + 1)));
    [left[i], left[j]] = [left[j]!, left[i]!];
  }
  const deal = left.slice(0, 3);
  if (deal.every((key) => STORM_PICKS[key].catch)) {
    const kind = left.slice(3).find((key) => !STORM_PICKS[key].catch);
    if (kind) deal[2] = kind;
  }
  return deal;
}

/** The glass funnel's size, a moment later. Shrinks slowly, comes back fast. */
export function glassSize(size: number, idleSeconds: number, dt: number): number {
  const next = idleSeconds > PICK.glassGrace ? size - 0.11 * dt : size + 0.55 * dt;
  return Math.min(1, Math.max(PICK.glassLeast, next));
}

/** The meal's size, a moment later: what everything pays, times this. About a quarter of a minute to the top, and no time at all to the floor. */
export function mealSize(size: number, idleSeconds: number, dt: number): number {
  return idleSeconds > PICK.mealGrace ? 1 : Math.min(PICK.mealMost, size + 0.13 * dt);
}

/**
 * One step of the shopping cart: it gets going late, goes on after you have let go, and
 * one wheel has its own ideas. Takes and returns a velocity.
 */
export function cartStep(
  velocity: { readonly x: number; readonly z: number },
  want: { readonly x: number; readonly z: number },
  clock: number,
  dt: number,
): { x: number; z: number } {
  const pushing = Math.hypot(want.x, want.z) > 0.01;
  const grip = 1 - Math.exp(-dt * (pushing ? 2.3 : 1.5));
  const x = velocity.x + (want.x - velocity.x) * grip;
  const z = velocity.z + (want.z - velocity.z) * grip;
  // The wheel: it turns the cart, it never speeds it up.
  const turn = 0.62 * Math.sin(clock * 4.6) * dt;
  return { x: x * Math.cos(turn) - z * Math.sin(turn), z: x * Math.sin(turn) + z * Math.cos(turn) };
}
