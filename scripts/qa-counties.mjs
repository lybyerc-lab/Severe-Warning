// [SW:QA:COUNTIES]
// Plays through every county that has a plan in COUNTY_KITS and asks two things of it.
// Is everything standing somewhere sensible: off the roads, out of the water, not inside
// its neighbour, not on top of a pickup? And can everything in it be done: every prop,
// stop, landmark, substation, building and bonus goal, with the big two holding until the
// storm has grown? Does it all come apart into its own pieces, and do the contractors turn up
// when it is gone? And does everyone get off the rides? Docs/COUNTY_ART_KIT.md explains the plans.
//
// Run `pnpm run build:playtest` first, then `node scripts/qa-counties.mjs`. Add storms to
// play more than the tornado: `node scripts/qa-counties.mjs tornado supercell derecho`.
// QA_COUNTY=downtown-core plays just the one. Leaves one picture a county in qa-artifacts/playtest/shots.
import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(projectRoot, 'qa-artifacts', 'playtest'), shots = path.join(dir, 'shots');
const page = await readFile(path.join(dir, 'index.html'));
const storms = process.argv.slice(2).length ? process.argv.slice(2) : ['tornado'];
await mkdir(shots, { recursive: true });

const server = http.createServer((request, response) => {
  if (request.url === '/') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.end(page); return; }
  response.writeHead(404); response.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ executablePath: process.env.QA_PLAY_BROWSER || undefined, args: ['--enable-unsafe-swiftshader'] });

// Runs in the page. The clock is ours, so a three minute run takes seconds and is the same every time.
function takeTheClock() {
  let now = performance.now(), id = 1e6; const start = Date.now() - now, frames = []; let timers = [];
  performance.now = () => now; Date.now = () => Math.round(now + start);
  window.requestAnimationFrame = f => frames.push(f);
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ t: now + ms, f, a, id: ++id }); return id; };
  window.clearTimeout = gone => { timers = timers.filter(x => x.id !== gone); };
  window.step = (ms, n = 1) => { for (let k = 0; k < n; k++) { now += ms; for (const x of timers.filter(x => x.t <= now)) { timers = timers.filter(y => y !== x); if (typeof x.f === 'function') x.f(...x.a); } for (const f of frames.splice(0)) f(now); } };
  window.blind = (ms, n) => { const draw = renderer.render; renderer.render = () => {}; try { step(ms, n); } finally { renderer.render = draw; } };
}

function begin([region, index, which]) {
  document.getElementById('mainMenu').style.visibility = 'hidden';
  selectedCampaignRegion = region; selectedCampaignIndex = index; selectMenuStorm(which);
  if (gameStarted) resetWarningRun(); else startRunFromMenu();
  selectStormClass(which); blind(33, 2); closeFrontPage(true); blind(33, 3);
  if (openingCinematicState.active) skipOpeningCinematic();
  blind(33, 4);
}

function misplaced() {
  const k = ctyNow(), wrong = [], all = [], v = new THREE.Vector3();
  const add = (name, t, extra) => {
    const b = new THREE.Box3(), g = t.meshData.group; g.updateWorldMatrix(true, true);
    g.traverse(m => { if (!m.isMesh || m.visible === false) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y - g.position.y < 3.2) b.expandByPoint(v); } });
    if (extra && extra.tree) { b.min.set(t.x - 1.2, 0, t.z - 1.2); b.max.set(t.x + 1.2, 5, t.z + 1.2); }
    all.push({ name: `${name} at ${Math.round(t.x)},${Math.round(t.z)}`, kind: name, x: t.x, z: t.z, b, ...extra });
  };
  targets.forEach(t => add(t.isTree ? 'tree' : t.meshData.kind || t.meshData.label, t, { tree: t.isTree, car: t.blockName === 'DEALERSHIP LOT', coupled: (CTY_KINDS[t.meshData.kind] || {}).coupled, over: (CTY_KINDS[t.meshData.kind] || {}).over }));
  landmarks.forEach(t => add(t.name, t)); comedyProps.forEach(t => { if (!t.roll) add(t.kind, t); }); chainSetpieces.forEach(t => add(t.name, t)); substations.forEach(t => add('substation', t));
  for (const a of all) {
    // The El stands on both kerbs with the street running underneath, which is what it is for.
    for (let r = a.over ? 1e3 : -320; r <= 320; r += 80) for (const ew of [true, false]) {
      const s = k.span ? k.span(r, ew) : null; if (s === false) continue;
      const h = lcLaneHalf(r) + .3, [lo, hi, from, to] = ew ? [a.b.min.z, a.b.max.z, a.b.min.x, a.b.max.x] : [a.b.min.x, a.b.max.x, a.b.min.z, a.b.max.z];
      if (s && (to < s[0] || from > s[1])) continue;
      if (hi > r - h && lo < r + h) wrong.push(`${a.name} is in the road`);
    }
    if (k.sea !== undefined && ctyWet(a.x, a.z) && !(k.afloat || []).some(n => a.kind.includes(n))) wrong.push(`${a.name} is in the water`);
    for (const p of mapPickups) if (!a.tree && p.x > a.b.min.x - 1 && p.x < a.b.max.x + 1 && p.z > a.b.min.z - 1 && p.z < a.b.max.z + 1) wrong.push(`${a.name} stands on a pickup`);
  }
  // Coupled freight, a ship in sections and cars on a lot are meant to touch.
  const train = n => /CAR$|SHIP$/.test(n);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]; if (a.car || b.car || a.kind === b.kind && train(a.kind) || a.over && b.over) continue;
    const x = Math.min(a.b.max.x, b.b.max.x) - Math.max(a.b.min.x, b.b.min.x), z = Math.min(a.b.max.z, b.b.max.z) - Math.max(a.b.min.z, b.b.min.z);
    if (x > 1 && z > 1) wrong.push(`${a.name} runs into ${b.name}`);
  }
  return wrong;
}

function playItAll() {
  const missed = [], big = landmarks.slice(); let clock = 150, boxes = 0;
  // Things come apart into their own pieces here. The old wreckage was plain boxes, and all of it went on this list.
  const list = activeExplosionFragments, push = list.push; list.push = function (...a) { boxes += a.length; return push.apply(this, a); };
  const sit = (t, n, done, every = 6) => {
    for (let k = 0; k < n && !done(); k++) {
      runTimeRemaining = clock; funnelIntegrity.value = 100; storm.pos.x = t.x + 2.5 * Math.sin(k * 1.1); storm.pos.z = t.z + 2.5 * Math.cos(k * 1.1);
      if (k % every === 0) { triggerAbility('primary'); triggerAbility('secondary'); triggerAbility('tertiary'); }
      blind(33, 3);
    }
    return done();
  };
  const grow = () => { efRating = 'EF-5'; destructionScore = Math.max(destructionScore, 90000); updateEFRating(); };
  sit(big[0], 20, () => big[0].destroyed); if (big[0].destroyed) missed.push(`${big[0].name} fell to a storm with no size`);
  const wreck = (t, n, name, every) => { if (t.destroyed) return; grow(); if (!sit(t, n, () => t.destroyed, every)) missed.push(`${name} will not fall`); };
  for (const stop of [1, 2, 3]) {
    clock = [0, 150, 90, 8][stop]; runTimeRemaining = clock; blind(33, 6);
    for (const t of chainSetpieces.filter(t => t.stage === stop)) wreck(t, 90, t.name);
    if (stop === 2) for (const t of big) wreck(t, 160, t.name);
    for (const t of comedyProps.filter(t => t.stage === stop)) wreck(t, 60, t.kind);
    if (stop === 3) for (const t of substations) wreck(t, 220, 'a substation');
  }
  for (const t of targets.slice()) wreck(t, 60, t.meshData.kind || t.meshData.label, 9);
  delete list.push; if (boxes) missed.push(`${boxes} plain boxes were thrown`);
  // Finish a county with time to spare and that is a clean sweep, and the builders come, and keep coming.
  clock = 40; runTimeRemaining = clock; funnelIntegrity.value = 100; blind(33, 90);
  if (!overtime.on) missed.push(`no clean sweep, with ${overtimeStanding().slice(0, 4).map(t => t.name || t.meshData.kind || t.meshData.label).join(', ') || 'nothing'} still up`);
  else {
    // The last thing to fall may have been out in the corner of the map, and they still have to find somewhere to build.
    storm.pos.x = storm.pos.z = -380; for (const t of targets) if (t.extra && !t.destroyed) damageTarget(t, 1e6);
    runTimeRemaining = clock; funnelIntegrity.value = 100; blind(33, 90);
    const first = targets.find(t => t.extra && !t.destroyed); if (first) wreck(first, 60, 'a rebuild'); else missed.push('no contractors came');
    const had = overtime.put; funnelIntegrity.value = 100; blind(33, 150); // Out in the corner of a small county they can run out of plots. With plenty of rebuilds up, that is a full street, not giving up.
    const upNow = overtime.builds.filter(b => b.t && !b.t.destroyed).length; if (overtime.put <= had && (upNow < 3 || overtimeSpot())) missed.push(`the contractors gave up, with ${upNow} rebuilds standing`);
  }
  // Counting cars takes luck; everything else has to be possible every time.
  for (const goal of districtChallenges) if (!goal.done && goal.kind !== 'vehicle') missed.push(`bonus goal "${goal.text}" stopped at ${goal.progress}`);
  // Everybody off, everybody counted, nobody put down in the water.
  const fair = getRideQaState();
  if (fair) {
    const off = fair.rides.filter(r => !r.running).reduce((sum, r) => sum + r.seats, 0);
    if (fair.exits !== off || fair.inTheAir + fair.standing !== off) missed.push(`${off} passengers lost their ride, ${fair.exits} were counted and ${fair.inTheAir + fair.standing} are about`);
    if (fair.wet) missed.push(`${fair.wet} passengers were put down in the water`);
  }
  runTimeRemaining = .05; blind(33, 40);
  if (!document.getElementById('resultsOverlay').classList.contains('active')) missed.push('no evening paper');
  return missed;
}

function look() {
  const out = [];
  for (const x of [-150, 0, 150]) for (const z of [-150, 0, 150, 220]) { storm.pos.x = x; storm.pos.z = z; blind(33, 14); storm.pos.x = x; storm.pos.z = z; step(33, 1); out.push([renderer.info.render.calls, Math.round(renderer.info.render.triangles / 1000)]); }
  return [Math.max(...out.map(o => o[0])), Math.max(...out.map(o => o[1]))];
}

let failures = 0;
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }), errors = [];
  // These checks drive the storm themselves. The mid-round choice would stop them to read the paper.
  await p.addInitScript(() => { globalThis.__SW_NO_PICKS__ = true; });
  p.setDefaultTimeout(600000); p.on('pageerror', error => errors.push(error.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.waitForFunction(() => document.getElementById('tvPaperHeadline')?.textContent && typeof COUNTY_KITS !== 'undefined');
  await p.evaluate(takeTheClock);
  const counties = await p.evaluate(() => {
    const out = [];
    for (let region = 0; region < 3; region++) for (let index = 0; index < 4; index++) { selectedCampaignRegion = region; selectedCampaignIndex = index; let level = null, world = null; try { level = getActiveCampaignLevel(); world = getCampaignWorldBlueprint(level); } catch { continue; } if (level && COUNTY_KITS[world.profile] && COUNTY_KITS[world.profile].id === level.id && !out.some(o => o.id === level.id)) out.push({ region, index, id: level.id, name: level.name }); }
    return out;
  });
  const say = (ok, what) => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${what}`); };
  say(counties.length >= 9, `${counties.length} counties have a plan`);
  for (const c of counties.filter(c => !process.env.QA_COUNTY || c.id === process.env.QA_COUNTY)) {
    await p.evaluate(begin, [c.region, c.index, storms[0]]); await p.waitForTimeout(1200);
    const wrong = await p.evaluate(misplaced); say(!wrong.length, `${c.name}: everything stands clear${wrong.length ? `: ${wrong.slice(0, 8).join('; ')}` : ''}`);
    const [draws, triangles] = await p.evaluate(look); say(draws <= 520 && triangles <= 560, `${c.name}: busiest view ${draws} draws, ${triangles},000 triangles`);
    await writeFile(path.join(shots, `county-${c.id}.jpg`), await p.screenshot({ type: 'jpeg', quality: 88 }));
    for (const which of storms) {
      await p.evaluate(begin, [c.region, c.index, which]);
      const missed = await p.evaluate(playItAll); say(!missed.length, `${c.name}, ${which}: everything can be done${missed.length ? `: ${missed.slice(0, 8).join('; ')}` : ''}`);
    }
  }
  say(!errors.length, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(' | ')}` : ''}`);
} finally {
  await browser.close(); server.close();
}
if (failures) { console.error(`${failures} problems`); process.exitCode = 1; }
