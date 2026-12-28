import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const baseUrl = process.env.QA_PLAY_URL || 'http://127.0.0.1:4173/';
const outputDir = path.resolve(process.env.QA_PLAY_OUTPUT || 'Docs');
const testedCommit = process.env.GITHUB_SHA || 'local';
const workflowRun = process.env.GITHUB_RUN_NUMBER || 'local';
const startedAt = new Date().toISOString();

await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.QA_PLAY_BROWSER || undefined,
  headless: true,
  args: [
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--use-angle=swiftshader'
  ]
});

const context = await browser.newContext({
  // [SW:UI:ORIENTATION_LOCK] The shipping app is landscape-locked, so the full
  // round has to be played landscape. This was 430x932 -- an orientation the
  // Android build cannot be in and the browser build now gates -- which meant
  // every playtest evidence run measured a layout no player ever sees.
  viewport: { width: 932, height: 430 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true
});
const page = await context.newPage();

const consoleErrors = [];
const pageErrors = [];
const consoleWarnings = [];
const failedRequests = [];

// The game resolves its audio sprite by probing three candidate paths in order
// (../assets/audio, assets/audio, audio) so the same file works from
// MechanicsLab/ during development and from www/ when packaged. In the packaged
// build the first two miss and the third succeeds, so a healthy boot logs two
// 404s per fetch by design. Chrome reports those as console errors with no URL
// attached, which is why they cannot be filtered from the console text alone.
//
// So: track failing responses by URL (where the URL IS available), exclude the
// known-benign probe misses, and drop the URL-less generic resource-load lines
// from the console tally. This is stricter than what it replaces, not looser --
// a 404 on a model or a script now has a named check of its own rather than
// hiding inside a generic console line.
const BENIGN_PROBE_PATHS = [
  '/assets/audio/storm-feel-manifest.json',
  '/assets/audio/storm-feel-sprite.wav'
];
const isBenignProbeMiss = url => BENIGN_PROBE_PATHS.some(suffix => {
  try {
    return new URL(url).pathname.endsWith(suffix);
  } catch {
    return false;
  }
});
const GENERIC_RESOURCE_ERROR = /^error: Failed to load resource:/;
// Chrome refuses navigator.vibrate() until the frame has been tapped, and logs
// an error for each refused call. Headless-only: on a device the player taps to
// start, so the call lands. Deliberately NOT fixed by gating the game's haptics
// on navigator.userActivation -- that silences this line but makes triggerHaptic
// untestable without a gesture, which breaks the haptic waveform audit. The
// harness is the right place to know this is an artifact of how it drives the
// page.
const BLOCKED_VIBRATE = /Blocked call to navigator\.vibrate/;

page.on('response', response => {
  if (response.status() < 400) return;
  const url = response.url();
  if (isBenignProbeMiss(url)) return;
  failedRequests.push(`${response.status()} ${url}`);
});
page.on('console', message => {
  const entry = `${message.type()}: ${message.text()}`;
  if (message.type() === 'error' && !GENERIC_RESOURCE_ERROR.test(entry) && !BLOCKED_VIBRATE.test(entry)) consoleErrors.push(entry);
  if (message.type() === 'warning') consoleWarnings.push(entry);
});
page.on('pageerror', error => pageErrors.push(String(error?.stack || error)));

async function readState() {
  return page.evaluate(() => {
    const safe = (fn, fallback = null) => {
      try { return fn(); } catch { return fallback; }
    };
    const visible = element => {
      if (!element) return false;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0 && rect.width > 0 && rect.height > 0;
    };
    const popupSelectors = [
      '.damage-popup', '.rampage-popup', '.score-popup', '.floating-score',
      '#rampageFeedbackLayer > *', '[class*="callout"]'
    ];
    const popupSet = new Set();
    for (const selector of popupSelectors) {
      document.querySelectorAll(selector).forEach(element => {
        if (visible(element)) popupSet.add(element);
      });
    }
    const relevantDom = {};
    document.querySelectorAll('[id]').forEach(element => {
      if (!/(timer|time|score|district|stage|combo|result|audio|voice|music|glass|objective|fps)/i.test(element.id)) return;
      const text = String(element.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) relevantDom[element.id] = text.slice(0, 500);
    });
    const direct = safe(() => ({
      runTimeRemaining: typeof runTimeRemaining !== 'undefined' ? runTimeRemaining : null,
      runActive: typeof runActive !== 'undefined' ? runActive : null,
      gameStarted: typeof gameStarted !== 'undefined' ? gameStarted : null,
      currentStage: typeof currentStage !== 'undefined' ? currentStage : null,
      destructionScore: typeof destructionScore !== 'undefined' ? destructionScore : null,
      efRating: typeof efRating !== 'undefined' ? efRating : null,
      funnelIntegrity: typeof funnelIntegrity !== 'undefined' && funnelIntegrity
        ? Number(funnelIntegrity.value.toFixed(1)) : null,
      ropedOut: typeof runEndedByRopeOut !== 'undefined' ? runEndedByRopeOut : null,
      peakEfRating: typeof peakEfRating !== 'undefined' ? peakEfRating : null,
      efMultiplier: typeof efMultiplier !== 'undefined' ? efMultiplier : null,
      baseScore: typeof baseScore !== 'undefined' ? baseScore : null,
      comboMultiplier: typeof comboMultiplier !== 'undefined' ? comboMultiplier : null,
      maxComboReached: typeof maxComboReached !== 'undefined' ? maxComboReached : null,
      stage3ElapsedSeconds: typeof stage3ElapsedSeconds !== 'undefined' ? stage3ElapsedSeconds : null,
      stormAudioReady: typeof stormAudioReady !== 'undefined' ? stormAudioReady : null,
      audioContextState: typeof audioCtx !== 'undefined' && audioCtx ? audioCtx.state : null,
      activeVoices: typeof activeVoiceCount === 'function' ? activeVoiceCount() : null,
      activeMusicVoices: typeof activeVoiceCount === 'function' ? activeVoiceCount('music') : null,
      musicLowEnergy: typeof decodedClipEnergy === 'function' ? decodedClipEnergy('music_drive_low') : null,
      musicHighEnergy: typeof decodedClipEnergy === 'function' ? decodedClipEnergy('music_drive_high') : null,
      stormPosition: typeof storm !== 'undefined' && storm?.pos ? { x: storm.pos.x, y: storm.pos.y, z: storm.pos.z } : null,
      recentAudioEvents: typeof recentAudioEvents !== 'undefined' ? recentAudioEvents.slice(0, 30).map(event => ({ ...event })) : []
    }), {});
    return {
      capturedAt: new Date().toISOString(),
      direct,
      visiblePopupCount: popupSet.size,
      resultsVisible: visible(document.getElementById('resultsOverlay')) || visible(document.getElementById('resultsModal')) || visible(document.querySelector('[class*="results"][class*="active"]')),
      mainMenuVisible: visible(document.getElementById('mainMenu')),
      audioPanelVisible: visible(document.getElementById('audioLabPanel')),
      relevantDom
    };
  });
}

// [SW:QA:STEERING] The driver used to cycle these eight directions on a timer,
// which was fine while a round could not be lost. It cannot survive funnel
// integrity: a storm that destroys nothing starves, and a random walk spends
// long stretches over empty ground. The first run under integrity ended at 46s
// remaining having scored NOTHING in district 3 -- the mechanic working, and a
// driver that is not a proxy for a person.
//
// So it now steers at the nearest thing worth hitting, falling back to the
// pattern when the page cannot tell it one. This is not the harness cheating:
// it presses the same keys a player would, and a rope-out is still recorded and
// reported if it happens.
const movementPattern = [
  ['KeyW'], ['KeyW', 'KeyD'], ['KeyD'], ['KeyS', 'KeyD'],
  ['KeyS'], ['KeyS', 'KeyA'], ['KeyA'], ['KeyW', 'KeyA']
];

/** Keys to hold to travel in a given world direction. W is -z, D is +x. */
function keysForHeading(dx, dz) {
  const held = [];
  if (dz < -0.38) held.push('KeyW');
  if (dz > 0.38) held.push('KeyS');
  if (dx > 0.38) held.push('KeyD');
  if (dx < -0.38) held.push('KeyA');
  return held;
}

/** The nearest live target, as a unit heading from the storm. */
async function headingToNearestTarget(page) {
  return page.evaluate(() => {
    if (typeof storm === 'undefined' || !storm?.pos) return null;
    let best = null;
    let bestDistance = Infinity;
    const consider = (x, z) => {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      const distance = Math.hypot(x - storm.pos.x, z - storm.pos.z);
      // Ignore whatever is already inside the funnel: it is being destroyed.
      if (distance < 12 || distance >= bestDistance) return;
      bestDistance = distance;
      best = { x, z };
    };
    if (typeof targets !== 'undefined' && Array.isArray(targets)) {
      targets.forEach(t => { if (t && !t.destroyed) consider(t.x, t.z); });
    }
    if (typeof landmarks !== 'undefined' && Array.isArray(landmarks)) {
      landmarks.forEach(l => { if (l && !l.destroyed) consider(l.x, l.z); });
    }
    if (!best) return null;
    const dx = best.x - storm.pos.x;
    const dz = best.z - storm.pos.z;
    const length = Math.hypot(dx, dz) || 1;
    return { dx: dx / length, dz: dz / length, distance: bestDistance };
  });
}
const activeKeys = new Set();
async function setMovement(keys) {
  for (const key of [...activeKeys]) {
    if (!keys.includes(key)) {
      await page.keyboard.up(key);
      activeKeys.delete(key);
    }
  }
  for (const key of keys) {
    if (!activeKeys.has(key)) {
      await page.keyboard.down(key);
      activeKeys.add(key);
    }
  }
}

const snapshots = [];
let completed = false;
let harnessError = null;
let movementIndex = 0;
let steeredMoves = 0;
let patternMoves = 0;
let nextMoveAt = 0;
let nextAbilityAt = 0;
let nextSnapshotAt = 0;
let runtimeMs = 0;

try {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForSelector('canvas', { timeout: 60000 });
  // The launch control has moved once already: the CRT/TV menu rework replaced
  // #btnStartMenu with #btnTvPower, and this harness sat waiting 60s for a
  // button that no longer existed, then reported the round, the district sweep
  // and every audio check as failed. Wait for whichever launch control the menu
  // currently offers rather than pinning one id, and say which one was used.
  const LAUNCH_SELECTORS = ['#btnTvPower', '#btnStartMenu', '#btnLaunchFromMap'];
  let usedLaunchSelector = null;
  const launchDeadline = Date.now() + 60000;
  while (Date.now() < launchDeadline && !usedLaunchSelector) {
    for (const selector of LAUNCH_SELECTORS) {
      if (await page.locator(selector).first().isVisible().catch(() => false)) {
        usedLaunchSelector = selector;
        break;
      }
    }
    if (!usedLaunchSelector) await page.waitForTimeout(250);
  }
  if (!usedLaunchSelector) {
    throw new Error(`No visible launch control after 60s. Tried: ${LAUNCH_SELECTORS.join(', ')}`);
  }
  console.log(`Launching round via ${usedLaunchSelector}`);
  await page.click(usedLaunchSelector, { force: true });
  // The morning paper lands before every run started from the menu, and holds the
  // clock until it is put down. It ignores taps for its first half second.
  const paperUp = await page.waitForSelector('#frontPage.up', { timeout: 20000 }).then(() => true, () => false);
  if (paperUp) {
    await page.waitForTimeout(900);
    await page.click('#fpGo', { force: true });
    await page.waitForSelector('#frontPage.up', { state: 'detached', timeout: 20000 });
  }
  await page.waitForTimeout(1500);

  const startState = await readState();
  snapshots.push({ label: 'start', elapsedSeconds: 0, ...startState });

  const roundStart = Date.now();
  // The run clock is real time, but any frame taking over a second contributes
  // ZERO to it (a guard against backgrounded tabs). On a slow software renderer
  // enough frames cross that line for a 180-second run to need well over 180
  // seconds of wall clock. At the old 205s the deadline was doing double duty as
  // an unreliable performance test: every run from #28 onward failed here on
  // `roundCompleted` while finishing the round perfectly well in about 225s.
  //
  // This check answers "does a round complete", so give it room to answer that.
  // Actual pace is reported as runtimeSeconds and wallClockOvershootSeconds
  // below (runtimeSeconds is already wall clock), which is where a genuine
  // slowdown should be read from.
  const hardDeadline = roundStart + 300000;
  while (Date.now() < hardDeadline) {
    runtimeMs = Date.now() - roundStart;
    // The storm has grown and the paper wants a headline: take the first one.
    await page.evaluate(() => { if (typeof pickIsOpen === 'function' && pickIsOpen()) document.querySelector('.pick-card')?.click(); });
    if (runtimeMs >= nextMoveAt) {
      const heading = await headingToNearestTarget(page).catch(() => null);
      if (heading) {
        const keys = keysForHeading(heading.dx, heading.dz);
        await setMovement(keys.length ? keys : movementPattern[movementIndex % movementPattern.length]);
        steeredMoves += 1;
      } else {
        await setMovement(movementPattern[movementIndex % movementPattern.length]);
        patternMoves += 1;
      }
      movementIndex += 1;
      // Re-aim often enough to actually arrive somewhere; the old 6.5s meant a
      // heading was held long past the thing it was aimed at.
      nextMoveAt += 1500;
    }
    if (runtimeMs >= nextAbilityAt) {
      await page.evaluate(() => {
        if (typeof triggerAbility === 'function') {
          triggerAbility('primary');
          triggerAbility('secondary');
          triggerAbility('tertiary');
        }
      });
      nextAbilityAt += 1300;
    }
    if (runtimeMs >= nextSnapshotAt) {
      const state = await readState();
      snapshots.push({ label: 'round', elapsedSeconds: Math.round(runtimeMs / 1000), ...state });
      const direct = state.direct || {};
      if (direct.runActive === false || state.resultsVisible || (Number.isFinite(direct.runTimeRemaining) && direct.runTimeRemaining <= 0)) {
        completed = true;
        break;
      }
      nextSnapshotAt += 5000;
    }
    await page.waitForTimeout(250);
  }

  await setMovement([]);
  await page.waitForTimeout(2500);

  await page.evaluate(() => {
    const button = document.getElementById('audioLabToggle');
    if (button) button.click();
  });
  await page.waitForTimeout(1000);

  const finalState = await readState();
  snapshots.push({ label: 'final', elapsedSeconds: Math.round(runtimeMs / 1000), ...finalState });
  await page.screenshot({ path: path.join(outputDir, 'QA_AUTOPLAY_SCREENSHOT.png'), fullPage: true });
} catch (error) {
  harnessError = String(error?.stack || error);
  try {
    snapshots.push({ label: 'failure', elapsedSeconds: Math.round(runtimeMs / 1000), ...(await readState()) });
    await page.screenshot({ path: path.join(outputDir, 'QA_AUTOPLAY_SCREENSHOT.png'), fullPage: true });
  } catch {}
} finally {
  await setMovement([]).catch(() => {});
  await browser.close();
}

// [SW:QA:EF_TIMELINE] Evidence, not a check.
//
// The EF ladder had two failures nothing here could have seen, because the run
// was never sampled for it: absolute thresholds that a real run cleared in a
// minute, and a badge that climbed EF-2 -> EF-4 without ever showing EF-3. This
// records when each rung appeared, at what score and in which district, so the
// next tuning argument starts from a curve instead of an anecdote.
//
// It is DELIBERATELY not a check. This harness's driver finishes a round near
// 11,000 points against a 45,000 target, so it never reaches the upper rungs and
// a "no rung was skipped" assertion over it could not fail. The guarantee lives
// in the unit tests over stepEfRating, which are deterministic; this is here to
// be read.
const efTimeline = [];
for (const snapshot of snapshots) {
  const rating = snapshot.direct?.efRating;
  if (!rating) continue;
  if (efTimeline.length && efTimeline.at(-1).efRating === rating) continue;
  efTimeline.push({
    elapsedSeconds: snapshot.elapsedSeconds,
    efRating: rating,
    destructionScore: snapshot.direct?.destructionScore ?? null,
    currentStage: snapshot.direct?.currentStage ?? null
  });
}

const stageSequence = snapshots
  .map(snapshot => snapshot.direct?.currentStage)
  .filter(value => Number.isFinite(value));
const progressionMonotonic = stageSequence.every((value, index) => index === 0 || value >= stageSequence[index - 1]);
const finalSnapshot = snapshots.at(-1) || {};
const finalEvents = finalSnapshot.direct?.recentAudioEvents || [];
const allEvents = snapshots.flatMap(snapshot => snapshot.direct?.recentAudioEvents || []);
const uniqueEvents = [...new Map(allEvents.map(event => [
  `${event.at}|${event.clip}|${event.trigger}|${event.status}`,
  event
])).values()];
const musicEvents = uniqueEvents.filter(event => String(event.clip || '').startsWith('music_'));
const mooEvents = uniqueEvents.filter(event => /^moo_\d+$/.test(String(event.clip || '')) || String(event.trigger || '').includes('moo'));
const glassEvents = uniqueEvents.filter(event => String(event.clip || '').includes('glass') || String(event.trigger || '').includes('glass'));
const maxVisiblePopupCount = Math.max(0, ...snapshots.map(snapshot => snapshot.visiblePopupCount || 0));
const lowEnergy = Math.max(0, ...snapshots.map(snapshot => Number(snapshot.direct?.musicLowEnergy) || 0));
const highEnergy = Math.max(0, ...snapshots.map(snapshot => Number(snapshot.direct?.musicHighEnergy) || 0));

const checks = {
  roundCompleted: completed || finalSnapshot.direct?.runActive === false || finalSnapshot.resultsVisible === true,
  noPageErrors: pageErrors.length === 0,
  noConsoleErrors: consoleErrors.length === 0,
  noFailedRequests: failedRequests.length === 0,
  districtProgressionMonotonic: progressionMonotonic,
  reachedDistrictThree: stageSequence.includes(3),
  popupCapObserved: maxVisiblePopupCount <= 4,
  musicDecodedWithEnergy: lowEnergy > 0 && highEnergy > 0,
  musicEventsObserved: musicEvents.length > 0,
  syntheticMooNeverPlayed: mooEvents.every(event => /^moo_\d+$/.test(String(event.clip || ''))),
  audioContextInitialized: snapshots.some(snapshot => snapshot.direct?.audioContextState === 'running'),
  harnessCompletedWithoutException: harnessError === null
};

const report = {
  schemaVersion: 1,
  testedCommit,
  workflowRun,
  startedAt,
  finishedAt: new Date().toISOString(),
  url: baseUrl,
  mode: 'normal-audio scripted full round',
  runtimeSeconds: Math.round(runtimeMs / 1000),
  wallClockOvershootSeconds: Math.max(0, Math.round(runtimeMs / 1000) - 180),
  checks,
  summary: {
    finalStage: finalSnapshot.direct?.currentStage ?? null,
    finalTimeRemaining: finalSnapshot.direct?.runTimeRemaining ?? null,
    finalDestructionScore: finalSnapshot.direct?.destructionScore ?? null,
    finalBaseScore: finalSnapshot.direct?.baseScore ?? null,
    maximumCombo: Math.max(0, ...snapshots.map(snapshot => Number(snapshot.direct?.maxComboReached) || 0)),
    maxVisiblePopupCount,
    musicLowEnergy: lowEnergy,
    musicHighEnergy: highEnergy,
    musicEventCount: musicEvents.length,
    mooEventCount: mooEvents.length,
    glassEventCount: glassEvents.length,
    finalActiveVoices: finalSnapshot.direct?.activeVoices ?? null,
    finalActiveMusicVoices: finalSnapshot.direct?.activeMusicVoices ?? null,
    peakEfRating: finalSnapshot.direct?.peakEfRating ?? null,
    // [SW:GAMEPLAY:INTEGRITY] A run can now end early. Recorded, not asserted:
    // this driver moves at random and is a far worse player than a person, so a
    // rope-out here is information about the driver as much as about the tuning.
    ropedOut: Boolean(finalSnapshot.direct?.ropedOut),
    finalIntegrity: finalSnapshot.direct?.funnelIntegrity ?? null,
    steeredMoves,
    patternMoves,
    lowestIntegrity: Math.min(...snapshots
      .map(s => s.direct?.funnelIntegrity)
      .filter(v => typeof v === 'number'), Infinity)
  },
  efTimeline,
  consoleErrors,
  failedRequests,
  consoleWarnings,
  pageErrors,
  harnessError,
  musicEvents,
  mooEvents,
  glassEvents,
  finalAudioEvents: finalEvents,
  snapshots
};

await writeFile(path.join(outputDir, 'QA_AUTOPLAY_REPORT.json'), `${JSON.stringify(report, null, 2)}\n`);

const status = value => value ? 'PASS' : 'FAIL';
const markdown = `# QA Automated Full-Round Report

- Tested commit: \`${testedCommit}\`
- Workflow run: \`${workflowRun}\`
- Mode: normal-audio scripted full round
- Started: ${startedAt}
- Finished: ${report.finishedAt}
- Runtime: ${report.runtimeSeconds} seconds

## Checks

| Check | Result |
|---|---|
${Object.entries(checks).map(([name, value]) => `| ${name} | ${status(value)} |`).join('\n')}

## Round result

- Final district: ${report.summary.finalStage ?? 'unknown'}
- Time remaining: ${report.summary.finalTimeRemaining ?? 'unknown'}
- Destruction score: ${report.summary.finalDestructionScore ?? 'unknown'}
- Base score: ${report.summary.finalBaseScore ?? 'unknown'}
- Maximum combo: ${report.summary.maximumCombo}
- Maximum simultaneous visible popups: ${report.summary.maxVisiblePopupCount}
- Music low/high decoded energy: ${report.summary.musicLowEnergy.toFixed(6)} / ${report.summary.musicHighEnergy.toFixed(6)}
- Music events observed: ${report.summary.musicEventCount}
- Moo events observed: ${report.summary.mooEventCount}
- Glass events observed: ${report.summary.glassEventCount}
- Final active voices: ${report.summary.finalActiveVoices ?? 'unknown'}
- Peak EF rating: ${report.summary.peakEfRating ?? 'unknown'}
- Ended by rope-out: ${report.summary.ropedOut ? 'YES' : 'no'} (lowest integrity ${Number.isFinite(report.summary.lowestIntegrity) ? report.summary.lowestIntegrity : 'n/a'})
- Driver headings: ${report.summary.steeredMoves} steered at a target, ${report.summary.patternMoves} fell back to the pattern

## EF ladder (recorded, not asserted)

Sampled every 5 seconds, so a rung held for less than that can be missed here.
The driver finishes well below the county target, so the upper rungs are not
expected to appear; the guarantee that no rung is skipped lives in the unit tests
over \`stepEfRating\`.

${efTimeline.length
  ? `| At | Rung | Score | District |\n|---|---|---|---|\n${efTimeline.map(entry => `| ${entry.elapsedSeconds}s | ${entry.efRating} | ${entry.destructionScore ?? '?'} | ${entry.currentStage ?? '?'} |`).join('\n')}`
  : 'No EF samples were captured.'}

## Errors

- Page errors: ${pageErrors.length}
- Console errors: ${consoleErrors.length}
- Harness exception: ${harnessError ? 'yes' : 'no'}

## Interpretation boundary

This automated browser round verifies control flow, progression, event routing, decoded audio energy, popup counts, and runtime errors. It cannot judge subjective loudness, realism, mix quality, mobile thermals, touch feel, or physical-device acceptance.
`;
await writeFile(path.join(outputDir, 'QA_AUTOPLAY_REPORT.md'), markdown);

const failedChecks = Object.entries(checks)
  .filter(([, passed]) => !passed)
  .map(([name]) => name);

if (failedChecks.length > 0) {
  console.error(`Full-round QA failed required checks: ${failedChecks.join(', ')}`);
  if (consoleErrors.length > 0) {
    console.error(`Captured console errors (${consoleErrors.length}):`);
    consoleErrors.forEach(err => console.error(`  - ${err}`));
  }
  if (pageErrors.length > 0) {
    console.error(`Captured page errors (${pageErrors.length}):`);
    pageErrors.forEach(err => console.error(`  - ${err}`));
  }
  process.exitCode = 1;
}
