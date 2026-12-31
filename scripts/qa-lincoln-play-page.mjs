// [SW:QA:LINCOLN_PLAY_PAGE]
// Opens the packed play page the way a phone does and plays through it: start
// screen, morning paper, opening, skip, damage, the cow launch, evening paper, the
// Moo-Lah shop, the next county, reload, the #look art viewer, and the iPhone's Home Screen card. Moved here from the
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

const beside = ['manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
// Only the page, its name and its icons are served. Anything else it asks for is a packing mistake.
const asked = [];
const server = http.createServer((request, response) => {
  if (request.url === '/') { response.writeHead(200, { 'Content-Type': 'text/html' }); response.end(page); return; }
  if (beside.includes(request.url.slice(1))) { response.writeHead(200, { 'Content-Type': request.url.endsWith('png') ? 'image/png' : 'application/manifest+json' }); readFile(path.join(dir, request.url.slice(1))).then(file => response.end(file)); return; }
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
  const startReady = () => p.waitForFunction(() => document.getElementById('tvPaperHeadline')?.textContent && document.getElementById('tvStormPhoto')?.naturalWidth > 0 && lcSky.image?.width > 0 && lcLeaf.image?.width > 0);
  // Nothing on a sheet may stick out of it or be cut off, on any phone.
  const pageFits = selector => p.evaluate(selector => {
    const sheet = document.querySelector(selector), edge = sheet.getBoundingClientRect(), wrong = [];
    for (const el of sheet.querySelectorAll('*')) {
      if (el.children.length || !el.textContent.trim() || !el.offsetHeight) continue;
      const r = el.getBoundingClientRect();
      if (r.left < edge.left - 1 || r.right > edge.right + 1 || r.top < edge.top - 1 || r.bottom > edge.bottom + 1) wrong.push(el.id || el.className || el.tagName);
    }
    for (const el of sheet.querySelectorAll('.cols > :not(.shot)')) if (el.offsetHeight && el.scrollHeight > el.clientHeight + 4) wrong.push(`${el.className} is cut off`);
    if (edge.left < 0 || edge.top < 0 || edge.right > innerWidth || edge.bottom > innerHeight) wrong.push('the page itself');
    return wrong;
  }, selector);
  const fitsEverywhere = async (selector, what) => {
    for (const [width, height] of [[667, 331], [780, 360], [915, 340], [915, 412], [1180, 820], [844, 390]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(500);
      const wrong = await pageFits(selector);
      if (wrong.length) throw new Error(`${what} at ${width}x${height}: ${wrong.join(', ')}`);
    }
    console.log(`PASS ${what} fits every phone and a tablet`);
  };

  // A player who has already unlocked everything still lands in Lincoln.
  await p.addInitScript(() => {
    globalThis.__SW_NO_PICKS__ = true; // until the step that is about them
    if (!localStorage.getItem('ridge_demo_campaign_v1')) localStorage.setItem('ridge_demo_campaign_v1', JSON.stringify({ schema: 1, selectedLevel: 1, unlockedLevel: 3, levels: {} }));
  });
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await startReady();
  await shot('start');
  check(await p.evaluate(() => document.getElementById('tvActiveCountyName').textContent === 'Lincoln County' && !document.querySelector('html.ridge')), 'the page opens on the start screen, in Lincoln');

  // [SW:UI:BULLETIN] This save is from before there were bulletins, so it has missed every story.
  step = 'this just in';
  await p.waitForFunction(() => !document.getElementById('tvBulletin').hidden);
  check(await p.evaluate(() => { const clip = document.getElementById('newsClip'); return STATION_NEWS.length > 1 && !document.getElementById('newsOthers').hidden && clip.src.startsWith('blob:') && clip.poster.length > 1000 && document.getElementById('newsTitle').textContent === STATION_NEWS[0].headline; }), 'someone back after an update gets one bulletin, with a clip and the older news in brief');
  for (const [width, height] of [[667, 331], [844, 292], [915, 412], [1180, 820], [844, 390]]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(400);
    const out = await p.evaluate(() => { const glass = document.getElementById('tvBulletin').getBoundingClientRect(); return [...document.querySelectorAll('#tvBulletin :is(h2, p, li, b, button, .news-live)')].filter(el => el.offsetHeight).filter(el => { const r = el.getBoundingClientRect(); return r.left < glass.left || r.right > glass.right || r.top < glass.top || r.bottom > glass.bottom; }).map(el => el.id || el.textContent) .concat(document.querySelector('.news-third').offsetHeight > glass.height * 0.66 ? 'it covers the clip' : []); });
    if (out.length) throw new Error(`the bulletin at ${width}x${height}: ${out.join(', ')}`);
  }
  await shot('this-just-in');
  await p.locator('#newsClose').tap();
  await p.waitForFunction(() => document.getElementById('tvBulletin').hidden);
  check(await p.evaluate(() => localStorage.getItem('ridge_demo_news_v1') === STATION_NEWS[0].id && !document.getElementById('tvViewMain').inert), 'it fits every phone, and once read it is not shown again');

  step = 'start a run';
  await p.locator('#btnTvPower').tap();
  await p.waitForFunction(() => frontPageUp);
  await p.waitForTimeout(1200);
  const held = await p.evaluate(() => [runTimeRemaining, openingCinematicState.elapsed]);
  await shot('morning-paper');
  await p.waitForTimeout(600);
  check(await p.evaluate(before => before[0] === runTimeRemaining && before[1] === openingCinematicState.elapsed && document.getElementById('fpHeadline').textContent === document.getElementById('tvPaperHeadline').textContent, held), 'the morning paper lands, matches the start screen, and stops the clock');
  await fitsEverywhere('.sheet.fp', 'the morning paper');
  await p.touchscreen.tap(300, 200);
  await p.waitForFunction(() => !frontPageUp && openingCinematicState.elapsed > 0);
  await p.waitForTimeout(900);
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

  step = 'sound';
  await p.waitForFunction(() => stormAudioReady, null, { timeout: 60_000 });
  await p.evaluate(() => {
    // Some browsers leave a little silence in front of an MP3. The tick says how much.
    const real = stormAudioBuffer, late = 0.047, rate = real.sampleRate, head = new Float32Array(Math.round(rate * 0.4)), was = stormAudioManifest.clips.bolt_1.offset;
    head.set(real.getChannelData(0).slice(0, Math.round(rate * 0.3)), Math.round(rate * late));
    stormAudioBuffer = { sampleRate: rate, getChannelData: () => head };
    alignStormAudio();
    stormAudioBuffer = real;
    const moved = stormAudioManifest.clips.bolt_1.offset - was;
    for (const clip of Object.values(stormAudioManifest.clips)) clip.offset -= moved;
    if (Math.abs(moved - late) > 0.001) throw new Error(`the sound file was ${late} s late and the game made it ${moved}`);
    for (const name of new Set([...Object.values(AUDIO_VARIANTS).flat(), ...Object.values(STORM_BEDS).flat().map(layer => layer[0])])) if (!(decodedClipEnergy(name) > 0.004)) throw new Error(`${name} is silent`);
  });
  const buttons = await p.evaluate(() => {
    const heard = [], was = currentStorm;
    for (const storm of ['supercell', 'derecho', 'tornado']) {
      selectStormClass(storm);
      for (const slot of ['primary', 'secondary', 'tertiary']) {
        cooldowns[slot].current = 0;
        recentAudioEvents.length = 0;
        triggerAbility(slot);
        const sound = recentAudioEvents.filter(event => event.trigger.startsWith('ability:')).pop();
        heard.push(sound && sound.status === 'played' ? sound.trigger.slice(8) : `${storm} ${slot}: nothing`);
        cooldowns[slot].current = 0;
      }
    }
    selectStormClass(was);
    return heard.join(' ');
  });
  check(buttons === 'hail blast bolt sweep burst gale pull gust bolt', `every storm has its own three sounds (${buttons})`);

  step = 'damage';
  await p.evaluate(() => {
    if (measureRoadGroundAgreement().maxLiftError > 0.001 || townCars.some(car => !Number.isFinite(car.x + car.z))) throw new Error('roads');
    const barn = targets.find(t => t.meshData.lc?.[0] === 'BARN' && !t.destroyed);
    for (let stage = 1; stage <= 3; stage++) {
      // A true 35% of it each time: a small storm's hits count for more, see [SW:GAMEPLAY:TOWN_STRENGTH].
      damageTarget(barn, barn.maxHealth * 0.35 / townHit(barn));
      if (barn.meshData.base.geometry !== lcGeo(...barn.meshData.lc, stage)) throw new Error(`barn stage ${stage}`);
    }
  });
  console.log('PASS a barn breaks in three stages');

  step = 'Cow 17';
  await p.evaluate(() => { const cow = animals.find(a => a.id === 17); storm.pos.set(cow.x, cow.groundY, cow.z); for (let i = 0; i < 65; i++) updateBovineSignature(0.02); });
  await tap('#btnAbility2');
  await p.evaluate(() => {
    if (!animals.find(cow => cow.id === 17).jet) throw new Error('GUST did not launch the cow');
    for (let i = 0; i < 300; i++) { updateBovineSignature(0.02); pressFrame(); }
    if (air.best < 100) throw new Error('the landing was not recorded');
    // The herd goes up too, one storm's width at a time. Everybody has to come down on her hooves, in one piece.
    const upright = cow => new THREE.Vector3(0, 1, 0).applyQuaternion(cow.mesh.quaternion).y > 0.98;
    const herd = animals.slice(0, 8), hero = herd[0];
    if (!herd.every(cow => cow.mesh.material.map?.image?.width === 1536)) throw new Error('a cow has no paint on');
    for (const cow of herd) {
      storm.pos.set(cow.x, cow.groundY, cow.z);
      for (let i = 0; i < 100; i++) updateBovineSignature(0.02);
      if (!cow.airborne || !cow.rig || cow.rig.a.some(turn => !(Math.abs(turn) < 2))) throw new Error(`cow ${cow.id} did not fly`);
      if (cow === hero && !(cow.fly.hero > 0.9 && cow.rig.cape.visible)) throw new Error('Cow 17 did not strike the pose');
      storm.pos.set(cow.x > 0 ? -370 : 370, 0, 0);
      for (let i = 0; i < 200; i++) { updateBovineSignature(0.02); updateProductionCow17(0.02); }
      if (cow.airborne || cow.fly || !(cow.rig ? cow.rig.skin.parent === cow.mesh : cow.mesh.layers.mask & 1) || !upright(cow)) throw new Error(`cow ${cow.id} did not land on her feet`);
    }
    // On the ground they graze, and when the storm comes they lose their heads, but never run far enough to be hard to catch.
    const cow = animals.find(cow => cow.id === 5), beside = (gap, ticks, look = () => {}) => {
      for (let i = 0; i < ticks; i++) {
        storm.pos.set(cow.x - storm.radius * 1.8 - gap, 0, cow.z);
        camera.position.set(cow.x + 9, cow.groundY + 4, cow.z); camera.lookAt(cow.x, cow.groundY, cow.z); camera.updateMatrixWorld();
        updateBovineSignature(0.02); look();
      }
    };
    let grazed = false, ran = 0, face = '';
    beside(200, 700, () => { grazed ||= cow.rig?.bones[9].rotation.x > 0.8; });
    if (!grazed) throw new Error('nobody is grazing');
    beside(14, 150, () => { ran = Math.max(ran, Math.hypot(cow.x - cow.live.x, cow.z - cow.live.z)); face = cow.live.fear && cow.rig.face.visible; });
    if (!face || ran < 2 || ran > 6) throw new Error(`a frightened cow ran ${ran.toFixed(1)}`);
    if (animals.filter(cow => cow.rig && !cow.airborne).length > 14) throw new Error('too many cows have joints');
    for (const kind of ['gas', 'propane']) { const t = chainSetpieces.find(x => x.kind === kind); storm.pos.set(t.x, 0, t.z); damageNearbyChainSetpieces(500, 5); }
    for (let i = 0; i < 240; i++) airTick(0.02);
    if (air.links !== 2) throw new Error('chain hits');
    finishRun();
  });
  await p.waitForFunction(() => document.getElementById('resultsOverlay').classList.contains('active'));
  await p.waitForTimeout(1500);
  await shot('results');
  console.log('PASS GUST launches Cow 17, the flight is scored, the herd flies and lands on its feet, and the results page opens');

  step = 'evening paper';
  check(await p.evaluate(() => press.hasPhoto && press.hasCow && !document.getElementById('npCowPhoto').hidden && document.getElementById('newspaperStoryCopy').textContent.length > 60), 'the evening paper has its story, its photograph and its cow');
  await fitsEverywhere('.sheet.ep', 'the evening paper');

  step = 'Moo-Lah shop';
  await p.evaluate(() => { swRpgStore.moolah = 5000; });
  await p.locator('#btnOpenShopResults').tap();
  await p.waitForFunction(() => stormShowroom);
  await p.locator('.uv-card[data-key="twinFunnel"]').tap();
  await p.locator('.uv-do').first().tap();
  check(await p.evaluate(() => swRpgEquippedSlots().includes('twinFunnel') && swRpgStore.moolah === 5000 - SW_RPG_UPGRADES.twinFunnel.cost), 'the Twin Twister can be bought and goes straight onto the storm');
  await shot('shop');
  await p.locator('.uv-tab').nth(1).tap();
  await p.locator('.uv-card[data-key="crimson-fury"]').tap();
  await p.locator('.uv-do').first().tap();
  check(await p.evaluate(() => swRpgActiveSkinKey() === 'crimson-fury' && stormLookKey === 'crimson-fury'), 'a look can be bought and the storm is wearing it');
  await p.locator('.uv-done').tap();
  await p.waitForFunction(() => !stormShowroom);

  step = 'next county';
  await p.evaluate(() => { missionObjectives.tornado.forEach(goal => { goal.done = true; }); destructionScore = 50000; finishRun(); });
  await p.locator('#btnNextCampaign').tap();
  await p.waitForFunction(() => frontPageUp && document.getElementById('fpCounty').textContent.startsWith('Prairie Junction'));
  await p.waitForTimeout(700);
  check(await p.evaluate(() => document.getElementById('fpSkip').offsetHeight === 0 && document.getElementById('fpStops').textContent.includes('Windmill Row')), 'the next county has its own front page and its own three stops');
  await p.locator('#fpGo').tap();
  await p.waitForFunction(() => runActive && !frontPageUp && runTimeRemaining < 180);
  await shot('next-county');

  step = 'tomorrow\u2019s headline';
  await p.evaluate(() => { globalThis.__SW_NO_PICKS__ = false; efRunClock = 20; destructionScore = Math.ceil(efScoreThreshold('ef4')); });
  await p.waitForFunction(() => efRating === 'EF-4');
  await p.waitForTimeout(1500);
  check(await p.evaluate(() => !pickIsOpen() && !stormPicks.due), 'nobody is stopped for a headline on the way up to EF-4');
  check(await p.evaluate(() => {
    const was = pickPlan, asks = plan => { pickPlan = plan; stormPicks.asked = 0; return [1, 2, 3, 4, 5].filter(rank => { stormPicks.due = false; pickDue(rank); return stormPicks.due; }).join(); };
    const out = [asks('off'), asks('once'), asks('thrice')].join(' / ');
    pickPlan = was; stormPicks.due = false; stormPicks.asked = 0;
    return out === ' / 5 / 1,3,4';
  }), 'the upgrades setting: off never asks, 1 time asks at EF-5, 3 times at EF-1, EF-3 and EF-4');
  check(await p.evaluate(() => {
    const was = [pickPlan, runTimeRemaining], due = () => { const is = stormPicks.due; stormPicks.due = false; return is; };
    const late = plan => { pickPlan = plan; stormPicks.asked = 0; return [61, 59, 58].map(left => { runTimeRemaining = left; pickTick(0.001); return due(); }); };
    const out = [late('off'), late('thrice'), late('once')].join(' / ');
    pickDue(5); const again = due();
    [pickPlan, runTimeRemaining] = was; stormPicks.asked = 0;
    return out === 'false,false,false / false,false,false / false,true,false' && !again;
  }), 'on 1 time, a storm short of EF-5 is asked with a minute left, and not again if it gets there after all');
  await p.evaluate(() => { destructionScore = Math.ceil(efScoreThreshold('ef5')); });
  await p.waitForFunction(() => pickIsOpen());
  const stopped = await p.evaluate(() => runTimeRemaining);
  await p.waitForTimeout(1200);
  await shot('headlines');
  check(await p.evaluate(was => runTimeRemaining === was && isPaused && new Set([...document.querySelectorAll('.pick-card')].map(card => card.dataset.pick)).size === 3 && [...document.querySelectorAll('.pick-card img')].every(photo => photo.naturalWidth > 0), stopped), 'the storm grows, the clock stops, and there are three headlines to choose from');
  for (const [width, height] of [[667, 331], [780, 360], [915, 340], [1180, 820], [844, 390]]) {
    await p.setViewportSize({ width, height });
    // The longest of them, wherever it lands.
    const wrong = await p.evaluate(() => {
      const out = [], cards = [...document.querySelectorAll('.pick-card')], all = globalThis.__SW_ECONOMY__.STORM_PICKS, was = cards.map(card => [card.children[1].textContent, card.children[2].textContent]);
      for (const pick of Object.values(all)) {
        for (const card of cards) { card.children[1].textContent = pick.name; card.children[2].textContent = pick.line; }
        for (const el of [document.getElementById('pickTitle'), ...cards]) { const r = el.getBoundingClientRect(); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || el.scrollHeight > el.clientHeight + 1) out.push(`${pick.name} ${Math.round(r.top)}-${Math.round(r.bottom)}`); }
      }
      cards.forEach((card, i) => { [card.children[1].textContent, card.children[2].textContent] = was[i]; });
      return out;
    });
    if (wrong.length) throw new Error(`the headlines do not fit ${width}x${height}: ${wrong.join(', ')}`);
  }
  const chosen = await p.evaluate(() => document.querySelectorAll('.pick-card')[1].dataset.pick);
  await p.locator('.pick-card').nth(1).tap();
  await p.waitForFunction(was => !pickIsOpen() && !isPaused && runTimeRemaining !== was, stopped);
  check(await p.evaluate(key => picked(key) && stormPicks.taken.length === 1, chosen), 'tapping one takes it, and the storm carries on');
  // Each of them does what it says.
  await p.evaluate(() => {
    const need = (ok, what) => { if (!ok) throw new Error(what); };
    const only = key => { pickReset(); if (key) pickTake(key); updateEFRating(); };
    only(null); const wide = funnelScale, reach = storm.radius;
    only('tinyTerror'); need(Math.abs(funnelScale / wide - 0.5) < 1e-6 && storm.radius < reach, 'Tiny Terror did not shrink the storm');
    let was = destructionScore; comboMultiplier = 1; scoreDoublerTimer = 0; const tiny = addScore(100); only(null); comboMultiplier = 1; const plain = addScore(100);
    need(Math.abs(tiny / plain - 3) < 0.02, `Tiny Terror pays ${tiny / plain}`);
    need(funnelScale === wide && storm.radius === reach, 'a new run did not give the size back');
    only('glassFunnel'); need(pickHit() === 2, 'Glass Funnel does not hit twice as hard'); for (let i = 0; i < 90; i++) pickTick(0.05); updateEFRating(); need(funnelScale < wide * 0.8, 'Glass Funnel did not shrink');
    only('cattleDrive'); for (let i = 0; i < 40; i++) { pickTick(0.05); updateBovineSignature(0.05); }
    need(herdNow().length >= 8 && herdNow().every(cow => cow.airborne && isProtectedActor(cow) && Math.hypot(cow.x - storm.pos.x, cow.z - storm.pos.z) < 60), 'Cattle Drive has no herd');
    only('overtime'); need(overtime.early, 'the contractors were not booked');
    only('caffeinated'); storm.pos.set(0, 0, 0); for (let i = 0; i < 30; i++) pickDrive(1, 0, 40, 0.05); const there = storm.pos.x; need(there > 60, 'Caffeinated is not fast'); pickDrive(0, 0, 40, 0.05); need(storm.pos.x > there + 1, 'Caffeinated stops dead');
    only('insuranceFraud'); const t = targets.find(t => !t.isTree && !t.destroyed && !t.extra); damageTarget(t, t.maxHealth * 0.3 / townHit(t)); need(!pickClaim(t), 'a claim went through at once'); efRunClock += 5; need(pickClaim(t), 'the claim never went through');
    // The other five, somewhere with plenty still standing.
    const run = (n, done = () => false) => { for (let i = 0; i < n; i++) { funnelIntegrity.value = 100; pickTick(0.05); if (done()) return true; } return false; };
    only(null); const home = targets.find(t => !t.isTree && !t.meshData.small && !t.destroyed && !t.extra); storm.pos.set(home.x, 0, home.z);
    only('returnToSender'); const to = mailAddress(home); destroyTarget(home); need(stormPicks.air.length === 1, 'nothing was posted'); const sent = stormPicks.air[0]; need(run(80, () => !stormPicks.air.includes(sent)) && (to.destroyed || to.health < to.maxHealth), `the parcel was not delivered to ${to.name || to.meshData?.label}, ${to.health} of ${to.maxHealth}, ${stormPicks.air.length} still up`);
    only('gasStationSushi'); need(stormPicks.air.length === 3, 'no free samples'); run(80, () => !stormPicks.air.length); const car = townCars.find(c => !c.destroyed), hurt = () => targets.filter(t => t.destroyed || t.health < t.maxHealth).length, before = hurt(); car.destroyed = true; airSushi(car.group, storm.pos.x, storm.pos.z);
    need(run(80, () => !stormPicks.air.length) && hurt() > before, 'the sushi was fine'); need(run(100, () => !car.destroyed), 'no more traffic came');
    only('trailerMagnet'); const seen = new Set(); run(240, () => { for (const o of stormPicks.trailers) if (!o.t.destroyed) seen.add(o); }); need(seen.size >= 4, 'no trailers came');
    only(null); need(!targets.some(t => t.meshData.label === 'TRAILER'), 'the trailers stayed');
    only('comboMeal'); run(400, () => { pickHit(); }); comboMultiplier = 1; scoreDoublerTimer = 0; const fed = addScore(100); need(Math.abs(fed / plain - 3) < 0.02, `a full Combo Meal pays ${fed / plain}`); run(40); need(stormPicks.meal === 1, 'the meal was not dropped');
    only('comboMeal'); const stood = hurt();
    // It aims for what the player can see, so the camera has to be where it would be.
    camera.position.set(storm.pos.x, storm.pos.y + currentCamY, storm.pos.z + currentCamZ); camera.lookAt(storm.pos.x, storm.pos.y + activeStormFraming().lookAtY, storm.pos.z);
    only('rubberCounty'); need(stormPicks.rubber.length === 3, `${stormPicks.rubber.length} free samples of rubber`); const [ball] = stormPicks.rubber;
    let most = 0; const bouncing = () => { most = Math.max(most, stormPicks.rubber.length); return stormPicks.rubber.includes(ball); };
    need(run(240, () => !bouncing()) && ball.left === 0 && hurt() > stood + 3, `it did not bounce six times and hit something: ${ball.left} left, ${hurt() - stood} hit`); run(200, () => { bouncing(); }); need(most <= 5, `${most} things bouncing at once`);
    const cow = animals.find(c => c.id !== 17 && !c.airborne && !c.jet); cow.x = storm.pos.x + 150; cow.z = storm.pos.z; beginBovineFlight(cow); cow.altitude = 4; let turns = 0, last = 4, rising = false;
    for (let i = 0; i < 400 && cow.airborne; i++) { updateBovineSignature(0.02); if (cow.altitude > last && !rising) turns++; rising = cow.altitude > last; last = cow.altitude; }
    need(turns === 3 && !cow.airborne && !cow.boings && isProtectedActor(cow), `the cow bounced ${turns} times`);
    // The storm lets go of the ones it has caught, and does not grab them back in the middle of a bounce.
    cow.x = storm.pos.x + 4; cow.z = storm.pos.z; let out = false, far = 0; for (let i = 0; i < 300 && !(out && !cow.hop); i++) { funnelIntegrity.value = 100; updateBovineSignature(0.03); pickTick(0.03); out ||= Boolean(cow.hop); far = Math.max(far, Math.hypot(cow.x - storm.pos.x, cow.z - storm.pos.z)); }
    need(out && !cow.hop && far > 40, `the caught cow was ${out ? `let go and got ${Math.round(far)} away` : 'never let go'}`);
    only(null); need(!stormPicks.rubber.length && !animals.some(c => c.hop), 'still bouncing in the next run');
  });
  console.log('PASS all eleven headlines do what they say');

  step = 'reload';
  await p.evaluate(() => { localStorage.setItem('ridge_demo_upgrades_v1', 'thrice'); });
  await p.reload();
  await startReady();
  check(await p.evaluate(() => swRpgEquippedSlots().includes('twinFunnel') && swRpgActiveSkinKey() === 'crimson-fury' && document.getElementById('tvActiveStormVerbs').textContent.includes('Twin Twister') && document.getElementById('tvActiveCountyName').textContent === 'Lincoln County'), 'the storm still has its add-in and its look, and the page is back in Lincoln');
  check(await p.evaluate(() => {
    const chip = document.getElementById('btnUpgrades'), said = [chip.textContent];
    for (let i = 0; i < 2; i++) { chip.click(); said.push(chip.textContent); }
    return said.join() === 'UPGRADES: 3 TIMES,UPGRADES: OFF,UPGRADES: 1 TIME' && localStorage.getItem('ridge_demo_upgrades_v1') === 'once';
  }), 'the upgrades setting is remembered, and the switch on the set goes round all three');
  for (const [width, height] of [[667, 331], [780, 360], [915, 412], [844, 390]]) {
    await p.setViewportSize({ width, height });
    check(await p.evaluate(() => {
      cyclePickPlan(); cyclePickPlan();
      const box = [...document.querySelectorAll('.tv-dial-cluster, .tv-opt-chip, #btnTvPower')].map(el => el.getBoundingClientRect());
      const fits = box.every((r, i) => r.left >= 0 && r.right <= innerWidth && (!i || r.left >= box[i - 1].right - 0.5));
      cyclePickPlan();
      return fits;
    }), `the switches on the set fit side by side at ${width} by ${height}`);
  }
  check(await p.evaluate(() => air.best >= 100 && !air.links), 'the record survives a reload');

  // [SW:GAMEPLAY:SETTING_RECORDS] Starts from a save as the game wrote it before each setting had a best of its own.
  step = 'a best for each setting';
  const campaign = 'ridge_demo_campaign_v1', scores = 'severeWeatherHiScores';
  await p.evaluate(([campaign, scores]) => {
    const save = JSON.parse(localStorage.getItem(campaign));
    save.levels['lincoln-county'] = { stars: 3, bestScore: 51234, runs: 4, bestGrade: 'A', swept: 118 };
    localStorage.setItem(campaign, JSON.stringify(save));
    localStorage.setItem(scores, JSON.stringify({ tornado: 51234, supercell: 0, derecho: 22310 }));
  }, [campaign, scores]);
  await p.reload();
  await startReady();
  // What the start screen says on each setting, going once round the switch, and what is in the save.
  const onRecord = () => p.evaluate(([campaign, scores]) => {
    const said = {}, read = id => document.getElementById(id).textContent.replace(/\u00a0/g, ' ');
    for (let i = 0; i < 3; i++) { document.getElementById('btnUpgrades').click(); said[pickPlan] = `${read('tvActiveCountyTarget')} | ${read('tvActiveStormBest')}`; }
    const { stars, bestScore, bests, swept, clears } = JSON.parse(localStorage.getItem(campaign)).levels['lincoln-county'];
    return { said, county: JSON.stringify({ stars, bestScore, bests, swept, clears }), storms: localStorage.getItem(scores) };
  }, [campaign, scores]);
  const round = (plan, score) => p.evaluate(([plan, score]) => {
    while (pickPlan !== plan) document.getElementById('btnUpgrades').click();
    startRunFromMenu(); closeFrontPage(true); if (openingCinematicState.active) skipOpeningCinematic();
    destructionScore = score; finishRun();
    const said = document.getElementById('npBest').textContent.replace(/\u00a0/g, ' ');
    quitToMainMenu();
    return said;
  }, [plan, score]);
  const same = (got, want, what) => { if (got !== want) throw new Error(`${what}: got ${got}, not ${want}`); };
  let kept = await onRecord();
  same(kept.said.thrice, 'Best 51,234 with 3 upgrades, cleared in 1:58 | Best run with 3 upgrades: 51,234.', 'an old best on 3 times');
  same(kept.said.once, 'Nothing yet with 1 upgrade. Best 51,234 with 3 upgrades | No runs with 1 upgrade yet. Best 51,234 with 3 upgrades.', 'an old best on 1 time');
  console.log('PASS a best from before the setting is kept, under 3 times');
  same(await round('once', 70000), 'First on record here with 1 upgrade', 'the first run on 1 time');
  same(await round('thrice', 60000), 'Up from 51,234 with 3 upgrades', 'a better run on 3 times');
  same(await round('once', 65000), 'Best here with 1 upgrade: 70,000', 'a worse run on 1 time');
  await p.reload();
  await startReady();
  kept = await onRecord();
  same(kept.county, '{"stars":3,"bestScore":70000,"bests":{"off":0,"once":70000,"thrice":60000},"swept":118,"clears":{"off":0,"once":0,"thrice":118}}', 'the county in the save');
  same(kept.storms, '{"tornado":70000,"supercell":0,"derecho":22310,"bests":{"tornado":{"off":0,"once":70000,"thrice":60000}}}', 'the storms in the save');
  same(kept.said.once, 'Best 70,000 with 1 upgrade | Best run with 1 upgrade: 70,000.', 'the start screen on 1 time');
  same(kept.said.thrice, 'Best 60,000 with 3 upgrades, cleared in 1:58 | Best run with 3 upgrades: 60,000.', 'the start screen on 3 times');
  same(kept.said.off, 'Nothing yet with no upgrades. Best 70,000 with 1 upgrade | No runs with no upgrades yet. Best 70,000 with 1 upgrade.', 'the start screen on Off');
  console.log('PASS each setting keeps its own best, and none of them touches another');
  // The longest it can get: a million and a time on all three.
  await p.evaluate(() => {
    const all = { off: 1115320, once: 1134110, thrice: 1295480 }, times = { off: 141, once: 118, thrice: 98 };
    campaignProgress.levels['lincoln-county'] = { stars: 3, bestScore: 1295480, bests: all, swept: 98, clears: times };
    highScores = { tornado: 1295480, supercell: 1295480, derecho: 1295480, bests: { tornado: all, supercell: all, derecho: all } };
    updateTvMenuDisplays();
  });
  // Where a best is written, the card it must stay on, and what it must not run into there.
  for (const [open, view, bests, card, others] of [
    ['openCampaignMapModal', 'campaignMapModal', '#wxBests span, #wxBests b', 'article', '#btnLaunchFromMap, #wxFacts'],
    ['openStormSelectModal', 'stormSelectModal', '.best', 'button', '.yours'],
    ['closeStormSelectModal', 'tvViewMain', '#tvActiveCountyTarget, #tvActiveStormBest', 'article', 'button, img, canvas, h3, #tvActiveCountyStars'],
  ]) {
    await p.evaluate(open => globalThis[open](), open);
    await p.waitForFunction(view => !document.getElementById(view).hidden, view);
    if (open === 'openCampaignMapModal') same(await p.evaluate(() => [...document.querySelectorAll('#wxBests span, #wxBests b')].map(el => el.textContent.replace(/\u00a0/g, ' ')).join(' / ')), 'No upgrades / 1,115,320 / cleared in 2:21 / 1 upgrade / 1,134,110 / cleared in 1:58 / 3 upgrades / 1,295,480 / cleared in 1:38', 'the weather map');
    for (const [width, height] of [[667, 331], [780, 360], [915, 412], [844, 390]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(300);
      const wrong = await p.evaluate(([view, bests, card, others]) => {
        const out = [], found = document.getElementById(view).querySelectorAll(bests);
        for (const el of found) {
          const words = document.createRange(); words.selectNodeContents(el);
          const r = words.getBoundingClientRect(), on = el.closest(card), edge = on.getBoundingClientRect();
          const meets = [...on.querySelectorAll(others)].map(other => [other, other.getBoundingClientRect()]).filter(([, o]) => o.height && r.left < o.right - 1 && r.right > o.left + 1 && r.top < o.bottom - 1 && r.bottom > o.top + 1);
          if (!r.height || r.left < edge.left || r.right > edge.right || r.bottom > edge.bottom || r.top < edge.top) out.push(`"${el.textContent}" sticks out`);
          for (const [other] of meets) out.push(`"${el.textContent}" runs into ${other.id || other.className || other.tagName}`);
        }
        return found.length ? out : ['nothing there'];
      }, [view, bests, card, others]);
      if (wrong.length) throw new Error(`${view} at ${width}x${height}: ${wrong.join(', ')}`);
    }
    await shot(`bests-${view}`);
  }
  console.log('PASS the bests fit on the set, on the weather map and on the storm cards, on every phone');

  await p.evaluate(() => { location.hash = '#look'; });
  await p.reload();
  await p.waitForFunction(() => document.getElementById('ridgeLabel')?.textContent.includes('EF-5'));
  check(!asked.filter(url => !url.includes('favicon')).length, 'the art viewer still opens at #look, and the page needs nothing beside it');

  // [SW:UI:IPHONE] Chromium wearing an iPhone's name: the button, the card, and a save that makes it to the Home Screen.
  step = 'iPhone';
  check(await p.evaluate(() => swPhone === null && getComputedStyle(document.querySelector('.home-ask')).display === 'none'), 'nobody but an iPhone sees the iPhone button');
  {
    // Android's own list of what is wrong with the page as an app.
    const cdp = await p.context().newCDPSession(p);
    const found = await cdp.send('Page.getAppManifest'), app = JSON.parse(found.data || '{}');
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    // A private window is never installable, and that is what this check runs in.
    const wrong = [...found.errors.map(e => e.message), ...installabilityErrors.map(e => e.errorId).filter(id => id !== 'in-incognito')];
    check(app.display === 'fullscreen' && app.orientation === 'landscape' && app.name === 'Severe Weather Warning' && !wrong.length, `Android can install it, full screen and sideways (${wrong.join(', ') || 'nothing wrong'})`);
  }
  const phone = async (home, address, browserName = 'Version/27.0 Mobile/15E148 Safari/604.1') => {
    const context = await browser.newContext({ viewport: { width: 874, height: home ? 402 : 334 }, screen: { width: 402, height: 874 }, isMobile: true, hasTouch: true, userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${browserName}` });
    const tab = await context.newPage();
    tab.setDefaultTimeout(120000);
    tab.on('pageerror', error => errors.push(error.message));
    await tab.addInitScript(home => { Object.defineProperty(navigator, 'standalone', { value: home }); delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; }, home);
    await tab.goto(address);
    await tab.waitForFunction(() => document.getElementById('tvPaperHeadline')?.textContent && document.getElementById('tvStormPhoto')?.naturalWidth > 0);
    return tab;
  };
  const chat = await phone(false, `http://127.0.0.1:${server.address().port}/`, 'Mobile/15E148 [FBAN/MessengerForiOS]');
  await chat.locator('.tv-broadcast-header .home-ask').tap();
  check(await chat.evaluate(() => !document.querySelector('link[rel=manifest]') && document.getElementById('homeCopy').offsetHeight > 0 && !document.getElementById('homeSteps').offsetHeight && !location.hash), 'the browser inside a messaging app is sent to Safari');
  await chat.context().close();
  const best = 'ridge_demo_campaign_v1', tab = await phone(false, `http://127.0.0.1:${server.address().port}/`);
  await tab.evaluate(best => localStorage.setItem(best, JSON.stringify({ schema: 1, selectedLevel: 1, unlockedLevel: 3, levels: { 'lincoln-county': { bestScore: 51234, stars: 2 } } })), best);
  await tab.locator('.tv-broadcast-header .home-ask').tap();
  check(await tab.evaluate(() => { const r = document.querySelector('.home-card').getBoundingClientRect(), c = document.querySelector('.home-card'); return r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight; }), 'the iPhone card fits the screen');
  check(await tab.evaluate(() => { closeHomeCard(); openSwShopModal('upgrades'); const left = [...document.querySelectorAll('style')].filter(sheet => /\dvh\b/.test(sheet.textContent)).length; closeSwShopModal(); return document.getElementById('swShopStyles') && !left; }), 'in an iPhone tab everything is sized by what can be seen');
  const address = tab.url();
  await tab.context().close();
  const friend = await phone(false, address);
  check(await friend.evaluate(best => !location.hash && !(localStorage.getItem(best) || '').includes('51234'), best), 'a link passed to a friend does not hand over the save');
  await friend.context().close();
  const app = await phone(true, address);
  check(await app.evaluate(best => !location.hash && localStorage.getItem(best).includes('51234') && !document.documentElement.classList.contains('sw-short'), best), 'the Home Screen copy starts with the save from the browser');
  await app.evaluate(best => localStorage.setItem(best, localStorage.getItem(best).replace('51234', '61234')), best);
  await app.goto('about:blank');
  await app.goto(address);
  await app.waitForFunction(() => document.getElementById('tvPaperHeadline')?.textContent);
  check(await app.evaluate(best => localStorage.getItem(best).includes('61234'), best), 'the old save does not come back over a newer one');
  await app.context().close();
  if (errors.length) throw new Error(errors.join(' | '));
  console.log('Lincoln play page: all good');
} catch (error) {
  console.error(`FAIL at "${step}": ${error.message}${errors.length ? ` | page errors: ${errors.join(' | ')}` : ''}${asked.length ? ` | asked for: ${asked.join(', ')}` : ''}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
