// [SW:QA:LINCOLN_PLAY_PAGE]
// Opens the packed play page the way a phone does and plays through it: preview,
// opening, skip, damage, the cow launch, results, reload. Moved here from the
// lincoln-check workflow on playtest/lincoln-ef5, so the check now follows the
// source instead of a hand-made copy.
//
// Run `pnpm run build:playtest` first, then `node scripts/qa-lincoln-play-page.mjs`.
import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(projectRoot, 'qa-artifacts', 'playtest');
const page = await readFile(path.join(dir, 'index.html'));
const shots = path.join(dir, 'shots');
await mkdir(shots, { recursive: true });

// Only the page itself is served. Anything else it asks for is a packing mistake.
const asked = [];
const server = http.createServer((request, response) => {
  if (request.url === '/') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.end(page); return; }
  asked.push(request.url); response.writeHead(404); response.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

const browser = await chromium.launch({ executablePath: process.env.QA_PLAY_BROWSER || undefined, args: ['--enable-unsafe-swiftshader'] });
const errors = [];
let step = 'open the page';
try {
  const p = await browser.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  p.setDefaultTimeout(120000);
  p.on('pageerror', error => errors.push(error.message));
  const check = (ok, what) => { if (!ok) throw new Error(what); console.log(`PASS ${what}`); };
  const shot = async name => writeFile(path.join(shots, `${name}.jpg`), await p.screenshot({ type: 'jpeg', quality: 88 }));
  const tap = async id => { const r = await p.locator(id).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
  const previewReady = () => p.waitForFunction(() => document.getElementById('ridgeLabel')?.textContent.includes('EF-5'));

  // A player who has already unlocked everything still lands in Lincoln.
  await p.addInitScript(() => {
    if (!localStorage.getItem('ridge_demo_campaign_v1')) localStorage.setItem('ridge_demo_campaign_v1', JSON.stringify({ schema: 1, selectedLevel: 1, unlockedLevel: 3, levels: {} }));
  });
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await previewReady();
  await p.waitForFunction(() => lcSky.image?.width > 0 && lcLeaf.image?.width > 0);
  await shot('preview');

  step = 'start a run';
  await p.locator('#ridgePlay').tap();
  await p.waitForTimeout(1100);
  const state = () => ({ level: getActiveCampaignLevel().id, active: openingCinematicState.active, elapsed: openingCinematicState.elapsed, clock: runTimeRemaining, kit: targets.filter(t => t.meshData.lc).length });
  const start = await p.evaluate(state);
  check(start.active && start.kit > 50 && start.level === 'lincoln-county' && start.clock >= 179.99, 'a returning player gets Lincoln, its opening, and a full clock');
  await p.touchscreen.tap(350, 170);
  await p.waitForTimeout(450);
  const after = await p.evaluate(state);
  check(after.active && after.elapsed > start.elapsed, 'a stray tap does not interrupt the opening');

  step = 'opening';
  await p.evaluate(() => {
    for (const time of [1, 4, 7, 9, 11.8, 14, 16]) { openingCinematicState.elapsed = time; updateOpeningCinematic(0.001); }
    if (!openingCinematicState.playedCues.has('sip')) throw new Error('the last sip never played');
    updateOpeningCinematic(0.5);
    if (openingCinematicState.active || scene.getObjectByName('MooBrewOpeningCinematicGroup') || Math.abs(camera.position.z - storm.pos.z - currentCamZ) > 0.001) throw new Error('the opening did not hand over cleanly');
    startOpeningCinematic(); openingCinematicState.elapsed = 1;
  });
  await tap('#cinematicSkipBtn');
  await p.waitForFunction(() => !openingCinematicState.active);
  await shot('playing');
  console.log('PASS the opening plays to the end, hands over, and can be skipped');

  step = 'damage';
  await p.evaluate(() => {
    if (measureRoadGroundAgreement().maxLiftError > 0.001 || townCars.some(car => !Number.isFinite(car.x + car.z))) throw new Error('roads');
    const barn = targets.find(t => t.meshData.lc?.[0] === 'BARN' && !t.destroyed);
    for (let stage = 1; stage <= 3; stage++) {
      damageTarget(barn, barn.maxHealth * 0.35);
      if (barn.meshData.base.geometry !== lcGeo(...barn.meshData.lc, stage)) throw new Error(`barn stage ${stage}`);
    }
  });
  console.log('PASS a barn breaks in three stages');

  step = 'Cow 17';
  await p.evaluate(() => { const cow = animals.find(a => a.id === 17); storm.pos.set(cow.x, cow.groundY, cow.z); for (let i = 0; i < 65; i++) updateBovineSignature(0.02); });
  await tap('#btnAbility2');
  await p.evaluate(() => {
    if (!animals.find(cow => cow.id === 17).jet) throw new Error('GUST did not launch the cow');
    for (let i = 0; i < 300; i++) updateBovineSignature(0.02);
    if (air.best < 100) throw new Error('the landing was not recorded');
    for (const kind of ['gas', 'propane']) { const t = chainSetpieces.find(x => x.kind === kind); storm.pos.set(t.x, 0, t.z); damageNearbyChainSetpieces(500, 5); }
    for (let i = 0; i < 240; i++) airTick(0.02);
    if (air.links !== 2) throw new Error('chain hits');
    finishRun();
  });
  await p.waitForFunction(() => document.getElementById('resultsOverlay').classList.contains('active'));
  await shot('results');
  console.log('PASS GUST launches Cow 17, the flight is scored, and the results page opens');

  step = 'reload';
  await p.reload();
  await previewReady();
  check(await p.evaluate(() => air.best >= 100 && !air.links), 'the record survives a reload');
  check(!asked.filter(url => !url.includes('favicon')).length, 'the page needs nothing beside it');
  if (errors.length) throw new Error(errors.join(' | '));
  console.log('Lincoln play page: all good');
} catch (error) {
  console.error(`FAIL at "${step}": ${error.message}${errors.length ? ` | page errors: ${errors.join(' | ')}` : ''}${asked.length ? ` | asked for: ${asked.join(', ')}` : ''}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
