// [SW:BUILD:STORM_SOUNDS]
// Builds the one sound file the game plays from, out of the recordings in assets/sounds.
//
// Until December 2026 the storm itself was noise and sine waves worked out at 16 kHz,
// the button sounds were cut from that, and the fifteen real recordings were fetched
// off the internet on every build. Now everything here starts from a recording, the
// recordings live in the repository, and a build with no network gives the same file.
//
//   assets/sounds/sources.json  who recorded what, where it came from, on what terms
//   assets/audio/               what this writes: the sprite, its manifest, the credits
//
// `pnpm run audio:generate` runs this and then append-rampage-music.mjs.
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const soundDir = path.join(projectRoot, 'assets', 'sounds');
const audioDir = process.env.SEVERE_WEATHER_AUDIO_DIR
  ? path.resolve(process.env.SEVERE_WEATHER_AUDIO_DIR)
  : path.join(projectRoot, 'assets', 'audio');

const rate = 32000;
const samples = seconds => Math.max(1, Math.round(seconds * rate));

// The same storm every build.
let seed = 0x5e7e2e;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (low, high) => low + (high - low) * random();
const pick = list => list[Math.floor(random() * list.length)];

// ---------------------------------------------------------------- recordings
const catalogue = JSON.parse(await readFile(path.join(soundDir, 'sources.json'), 'utf8'));
const files = new Map();
for (const pack of catalogue.recordings) for (const file of pack.files) files.set(file.replace(/\.\w+$/, ''), pack);
const decoded = new Map();

function recording(name) {
  if (decoded.has(name)) return decoded.get(name);
  const pack = files.get(name);
  if (!pack) throw new Error(`${name} is not credited in assets/sounds/sources.json.`);
  const file = pack.files.find(entry => entry.replace(/\.\w+$/, '') === name);
  const result = spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(soundDir, file), '-ac', '1', '-ar', String(rate), '-f', 'f32le', 'pipe:1'], { maxBuffer: 256 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`ffmpeg could not read ${file}: ${result.error?.message || result.stderr}`);
  const bytes = result.stdout, signal = new Float64Array(Math.floor(bytes.length / 4));
  for (let i = 0; i < signal.length; i++) signal[i] = bytes.readFloatLE(i * 4);
  decoded.set(name, signal);
  return signal;
}

// Part of a recording, played faster or slower. Slower is also lower and bigger.
function take(name, { from = 0, to = Infinity, speed = 1 } = {}) {
  let source = typeof name === 'string' ? recording(name) : name;
  source = source.slice(samples(from) - (from ? 0 : 1), Math.min(source.length, to === Infinity ? source.length : samples(to)));
  if (speed === 1) return source;
  if (speed > 1) source = lowpass(lowpass(source, 0.44 * rate / speed), 0.44 * rate / speed);
  const output = new Float64Array(Math.floor(source.length / speed));
  for (let i = 0; i < output.length; i++) output[i] = sampleAt(source, i * speed);
  return output;
}

// What a recording is doing between two of its samples.
function sampleAt(source, at, round = false) {
  const wide = 8, base = Math.floor(at), size = source.length;
  let sum = 0;
  for (let k = base - wide + 1; k <= base + wide; k++) {
    const from = round ? ((k % size) + size) % size : k;
    if (from < 0 || from >= size) continue;
    const d = at - k, p = Math.PI * d;
    sum += source[from] * (Math.abs(d) < 1e-9 ? 1 : (wide * Math.sin(p) * Math.sin(p / wide)) / (p * p));
  }
  return sum;
}

// Wind does not hold a note. A gust falls as it goes past, a pull climbs, and a howl
// that lasts all afternoon wanders; without this the storm hums.
function glide(source, seconds, speed) {
  const output = new Float64Array(samples(seconds)), size = source.length;
  let at = 0;
  for (let i = 0; i < output.length; i++) {
    output[i] = sampleAt(source, at >= size ? size - 1 - (at - size) % size : at);
    at += speed(i / rate, i / output.length);
    if (at >= 2 * size) at -= 2 * size;
  }
  return output;
}
function wander(loop, amount) {
  const output = new Float64Array(loop.length), whole = loop.length / (2 * Math.PI);
  const off = x => Math.sin(x) + 0.17 * Math.sin(3 * x + 1.3) + 0.07 * Math.sin(5 * x + 4), start = off(0);
  for (let i = 0; i < loop.length; i++) output[i] = sampleAt(loop, i + amount * whole * (off(i / whole) - start), true);
  return output;
}

// ------------------------------------------------------------------- shaping
// One filter for everything. `hz` may be a function of time, which is what a gust is.
function filter(input, mode, hz, q = 0.707) {
  const output = new Float64Array(input.length), moving = typeof hz === 'function', k = 1 / q;
  let one = 0, two = 0, a1, a2, a3;
  const tune = f => {
    const g = Math.tan(Math.PI * Math.min(Math.max(f, 12), rate * 0.48) / rate);
    a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
  };
  if (!moving) tune(hz);
  for (let i = 0; i < input.length; i++) {
    if (moving && i % 16 === 0) tune(hz(i / rate, i / input.length));
    const v3 = input[i] - two, v1 = a1 * one + a2 * v3, v2 = two + a2 * one + a3 * v3;
    one = 2 * v1 - one; two = 2 * v2 - two;
    output[i] = mode === 'low' ? v2 : mode === 'band' ? k * v1 : input[i] - k * v1 - v2;
  }
  return output;
}
const lowpass = (input, hz, q) => filter(input, 'low', hz, q);
const highpass = (input, hz, q) => filter(input, 'high', hz, q);
const bandpass = (input, hz, q) => filter(input, 'band', hz, q);

const gainBy = (input, amount) => {
  const output = new Float64Array(input.length);
  for (let i = 0; i < input.length; i++) output[i] = input[i] * (typeof amount === 'function' ? amount(i / rate, i / input.length) : amount);
  return output;
};
const level = input => { let sum = 0; for (const v of input) sum += v * v; return Math.sqrt(sum / input.length) || 1e-9; };
const peakOf = input => { let top = 0; for (const v of input) top = Math.max(top, Math.abs(v)); return top || 1e-9; };
const even = input => gainBy(input, 0.1 / level(input));
const smooth = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const reversed = input => Float64Array.from(input).reverse();

// [time, level] points, eased from one to the next.
const shape = (input, points) => gainBy(input, t => {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [at, to] = points[i], [was, from] = points[i - 1];
    if (t <= at) return from + (to - from) * smooth((t - was) / (at - was));
  }
  return points[points.length - 1][1];
});
const edges = (input, attack = 0.003, release = 0.08) => {
  const seconds = input.length / rate;
  return gainBy(input, t => smooth(t / attack) * smooth((seconds - t) / release));
};

function mix(layers, seconds = null) {
  let length = seconds === null ? 0 : samples(seconds);
  if (seconds === null) for (const [signal, , at = 0] of layers) length = Math.max(length, signal.length + Math.round(at * rate));
  const output = new Float64Array(length);
  for (const [signal, amount = 1, at = 0] of layers) {
    const start = Math.round(at * rate);
    for (let i = 0; i < signal.length && start + i < length; i++) if (start + i >= 0) output[start + i] += signal[i] * amount;
  }
  return output;
}

// Squeezes loud against quiet so a phone speaker gets the roar and not just its peaks.
function press(input, { over = 0.12, ratio = 3, attack = 0.012, release = 0.16 } = {}) {
  const output = new Float64Array(input.length), up = Math.exp(-1 / (attack * rate)), down = Math.exp(-1 / (release * rate));
  let env = level(input);
  for (let i = 0; i < input.length; i++) {
    const size = Math.abs(input[i]) * 1.25;
    env = size > env ? size + (env - size) * up : size + (env - size) * down;
    output[i] = input[i] * (env > over ? Math.pow(env / over, 1 / ratio - 1) : 1);
  }
  return output;
}

// Sets the level a sound is heard at, then catches what sticks out above the ceiling.
function finish(input, loud, ceiling = 0.92) {
  // The ear, roughly, through a phone: little below 200 Hz, all of 1 to 5 kHz.
  const heard = highpass(input, 220), window = samples(0.3), half = samples(0.004);
  let sum = 0, best = 0;
  for (let i = 0; i < heard.length; i++) {
    sum += heard[i] * heard[i]; if (i >= window) sum -= heard[i - window] * heard[i - window];
    best = Math.max(best, sum / Math.min(window, heard.length));
  }
  const output = gainBy(input, loud / (Math.sqrt(best) || 1e-9)), hold = new Float64Array(output.length);
  let any = false;
  for (let i = 0; i < output.length; i++) { hold[i] = Math.min(1, ceiling / Math.abs(output[i] || 1e-9)); any ||= hold[i] < 1; }
  if (!any) return output;
  // The lowest hold within reach, eased in ahead of the peak and out after it.
  const low = new Float64Array(hold.length), queue = [];
  for (let i = 0; i < hold.length + half; i++) {
    if (i < hold.length) { while (queue.length && hold[queue[queue.length - 1]] >= hold[i]) queue.pop(); queue.push(i); }
    while (queue[0] < i - 2 * half) queue.shift();
    if (i >= half) low[i - half] = hold[queue[0]];
  }
  let run = half; // sum of a moving average that starts out fully open
  for (let i = 0; i < half; i++) run += low[Math.min(i, low.length - 1)];
  let slow = 1;
  for (let i = 0; i < output.length; i++) {
    const g = run / (2 * half);
    slow = Math.min(g, slow + (1 - slow) * 0.0004);
    output[i] = Math.max(-ceiling, Math.min(ceiling, output[i] * slow));
    run += low[Math.min(i + half, low.length - 1)] - (i >= half ? low[i - half] : 1);
  }
  return output;
}

// A long piece of weather out of a short one: overlapping handfuls from different places,
// and the end folded back over the start, so that going round is not something you hear.
function weather(name, seconds, { from = 0, to = Infinity, speed = 1, piece = 2.4 } = {}) {
  const source = take(name, { from, to, speed }), length = samples(seconds), fade = samples(Math.min(0.9, piece * 0.4));
  const long = Math.min(samples(piece), source.length - 1), step = long - fade, count = Math.max(2, Math.round(length / step)), stride = length / count;
  const span = Math.ceil(stride) + fade, output = new Float64Array(length);
  if (span > source.length) return weather(name, seconds, { from, to, speed, piece: source.length / rate * 0.8 });
  let last = -1e9;
  for (let n = 0; n < count; n++) {
    let start = 0;
    for (let tries = 0; tries < 12; tries++) { start = Math.floor(random() * (source.length - span)); if (Math.abs(start - last) > span * 0.35) break; }
    last = start;
    const at = Math.round(n * stride);
    for (let i = 0; i < span; i++) {
      const open = i < fade ? Math.sin(Math.PI / 2 * i / fade) : i >= span - fade ? Math.sin(Math.PI / 2 * (span - i) / fade) : 1;
      output[(at + i) % length] += source[start + i] * open;
    }
  }
  return output;
}

// Filters, squeezing and echoes have to go round the loop as well.
function round(loop, change) {
  const lead = Math.min(loop.length, samples(1.2)), twice = new Float64Array(loop.length + lead);
  twice.set(loop.slice(loop.length - lead)); twice.set(loop, lead);
  return change(twice).slice(lead);
}

// Bits: many small recordings thrown down at random, louder and quieter, higher and lower.
function litter(seconds, count, names, { wrap = false, when = random, speeds = [0.8, 1.4], levels = [0.15, 1] } = {}) {
  const output = new Float64Array(samples(seconds));
  for (let n = 0; n < count; n++) {
    const bit = take(pick(names), { speed: between(...speeds) }), amount = (levels[0] + (levels[1] - levels[0]) * random() ** 2.2) / peakOf(bit), at = Math.floor(when(n / count) * output.length);
    for (let i = 0; i < bit.length; i++) { const to = at + i; if (to < output.length) output[to] += bit[i] * amount; else if (wrap) output[to % output.length] += bit[i] * amount; }
  }
  return output;
}

const thump = (seconds, top, bottom, fall = 7) => {
  const output = new Float64Array(samples(seconds)); let phase = 0;
  for (let i = 0; i < output.length; i++) { const t = i / rate; phase += (bottom + (top - bottom) * Math.exp(-t * 9)) / rate; output[i] = Math.sin(2 * Math.PI * phase) * Math.exp(-t * fall) * smooth(t / 0.004); }
  return output;
};

// ---------------------------------------------------------------- the sounds
const clips = new Map(), loops = new Set();
const add = (name, signal, loud, ceiling) => clips.set(name, finish(edges(signal, 0.002, 0.05), loud, ceiling));
const addLoop = (name, signal, loud) => { loops.add(name); clips.set(name, round(signal, s => finish(s, loud, 0.8))); };

// What a storm sounds like when it is not hitting anything.
const turning = (seconds, slow, quick, depth) => (t => 1 + depth * Math.sin(2 * Math.PI * slow * t / seconds) + depth * 0.6 * Math.sin(2 * Math.PI * quick * t / seconds + 1.1));

// Tornado: a freight train, because that is what every single person says on the news.
{
  const long = 8.6;
  const train = round(weather('train-desert', long, { speed: 0.6, piece: 3 }), s => lowpass(press(highpass(s, 70), { over: 0.1, ratio: 4 }), 5200));
  const jet = round(weather('airliner', long, { from: 0.2, to: 4.9, speed: 0.82 }), s => highpass(s, 90));
  const deep = round(weather('wind-roaring', long), s => highpass(s, 34));
  const air = round(weather('rain-steady', long, { speed: 0.7 }), s => lowpass(highpass(s, 700), 4200));
  const body = mix([[even(train), 1], [even(jet), 0.62], [even(deep), 0.62], [even(air), 0.42]]);
  addLoop('loop_roar', gainBy(round(body, s => press(s, { over: 0.13, ratio: 2.4 })), turning(long, 6, 15, 0.13)), 0.15);
}
// The part of the wind that has found a gap to go through.
{
  const long = 9.7;
  const howl = wander(round(weather('wind-howl', long, { from: 0.9, to: 4.9, piece: 2.2 }), s => highpass(s, 210)), 0.16);
  const under = wander(round(weather('wind-howl', long, { from: 0.9, to: 4.9, piece: 2.6, speed: 0.74 }), s => highpass(s, 180)), -0.13);
  const whistle = wander(round(weather('wind-whistle', long, { speed: 0.72 }), s => highpass(s, 900)), 0.1);
  const air = round(weather('rain-steady', long, { speed: 0.8 }), s => highpass(s, 500));
  addLoop('loop_howl', round(mix([[even(howl), 0.8], [even(under), 0.6], [even(whistle), 0.7], [even(air), 0.6]]), s => press(s, { over: 0.12, ratio: 2 })), 0.15);
}
// Everything it picked up on the way.
addLoop('loop_debris', round(litter(7.3, 120, ['bfh1_wood_falling_02', 'bfh1_wood_breaking_01', 'bfh1_wood_breaking_04', 'bfh1_metal_hit_01', 'bfh1_metal_falling_02', 'bfh1_rock_falling_04', 'bfh1_rock_falling_08', 'bfh1_wood_falling_01', 'bfh1_hit_01'], { wrap: true, speeds: [0.7, 1.5], levels: [0.12, 0.5] }), s => press(lowpass(highpass(s, 240), 6000), { over: 0.05, ratio: 2.4, attack: 0.002, release: 0.08 })), 0.13);
// Supercell: a lot of water, some of it solid, under something that has not finished growling.
{
  const long = 7.9;
  const near = round(weather('rain-louisiana', long), s => highpass(s, 160));
  const wide = round(weather('rain-steady', long), s => highpass(s, 240));
  const roofs = round(weather('rain-greenhouse', long), s => highpass(s, 180));
  addLoop('loop_rain', mix([[even(near), 1], [even(wide), 0.55], [even(roofs), 0.6]]), 0.15);
}
addLoop('loop_hail', round(mix([[even(weather('hail', 8.3, { piece: 3 })), 1], [even(weather('hail', 8.3, { speed: 0.78, piece: 3 })), 0.8]]), s => press(highpass(s, 420), { over: 0.1, ratio: 2.6, attack: 0.002 })), 0.13);
{
  const long = 9.4;
  const roll = round(weather('thunder-roll', long, { speed: 0.62, piece: 3.4 }), s => lowpass(highpass(s, 40), 900));
  const deep = round(weather('wind-roaring', long, { speed: 0.8 }), s => highpass(s, 34));
  const air = round(weather('airliner', long, { from: 0.2, to: 4.9, speed: 0.6 }), s => lowpass(highpass(s, 120), 1500));
  addLoop('loop_growl', gainBy(round(mix([[even(roll), 1], [even(deep), 0.7], [even(air), 0.55]]), s => press(s, { over: 0.12, ratio: 2.6 })), turning(long, 2, 5, 0.16)), 0.13);
}
// Derecho: straight across a field in Texas and in no mood to turn.
{
  const long = 11.2;
  const field = round(weather('wind-texas', long, { piece: 5 }), s => highpass(s, 60));
  const winter = wander(round(weather('wind-winter', long, { speed: 0.9 }), s => highpass(s, 200)), 0.12);
  const air = round(weather('rain-steady', long, { speed: 0.62 }), s => highpass(s, 600));
  const train = round(weather('train-desert', long, { speed: 0.74 }), s => bandpass(s, 700, 0.5));
  const whistle = wander(round(weather('wind-whistle', long, { speed: 0.6 }), s => highpass(s, 700)), 0.14);
  addLoop('loop_gale', round(mix([[even(field), 1], [even(winter), 0.85], [even(train), 0.6], [even(whistle), 0.4], [even(air), 0.45]]), s => press(s, { over: 0.2, ratio: 1.5 })), 0.15);
}
// Under PULL, for as long as it is pulling.
{
  const long = 3.2;
  const suck = wander(round(weather('wind-howl', long, { from: 0.9, to: 4.9, speed: 1.32, piece: 1.6 }), s => highpass(s, 260)), 0.12);
  const train = round(weather('train-desert', long, { speed: 1.15, piece: 1.7 }), s => bandpass(s, 900, 0.6));
  addLoop('loop_pull_suction', gainBy(mix([[even(suck), 0.7], [even(train), 1]]), turning(long, 23, 41, 0.24)), 0.15);
}

// ---- buttons ----
// All of the wind at once, to be bent into whatever a button needs.
const windy = (howl = 0.4, whistle = 0.7) => mix([[even(take('train-desert')), 1], [even(take('rain-steady', { speed: 0.85 })), 0.75], [even(take('wind-whistle', { from: 0.4 })), whistle], [even(take('wind-howl', { from: 0.8 })), howl]], 4);
// Wind that starts all at once and leaves by the far end of the street.
function gust(speed, seconds, { top = 7500, bottom = 420, fall = 0.42, attack = 0.035 } = {}) {
  const past = glide(windy(), seconds, t => speed * (0.8 + 0.5 * Math.exp(-t / 0.5)));
  return gainBy(lowpass(highpass(past, 110), t => bottom + (top - bottom) * Math.exp(-t / (fall * 0.8))), t => smooth(t / attack) * (0.86 * Math.exp(-t / fall) + 0.14 * smooth((seconds - t) / 0.6)));
}
const debrisTrail = (seconds, count, from, spread) => highpass(litter(seconds, count, ['bfh1_wood_breaking_04', 'bfh1_wood_falling_02', 'bfh1_metal_hit_04', 'bfh1_metal_falling_02', 'bfh1_falling_01', 'bfh1_glass_falling_01'], { when: () => (from + spread * random() ** 1.6) / seconds, speeds: [0.8, 1.3] }), 220);
for (const [i, speed] of [1.05, 0.92].entries()) {
  add(`gust_surge_${i + 1}`, mix([[gust(speed, 1.75), 9], [thump(0.5, 96, 40, 8), 0.55], [debrisTrail(1.75, 9, 0.12, 0.9), 0.5]]), 0.30);
}
// The same thing backwards: it comes up out of nothing, and then it has you.
for (const [i, speed] of [1, 0.88].entries()) {
  const long = 1.62, inhale = glide(windy(0.7), long, t => speed * (0.7 + 0.85 * (t / long) ** 1.8));
  const rising = gainBy(lowpass(highpass(inhale, t => 90 + 260 * (t / long) ** 2), t => 380 + 7200 * (t / long) ** 2.6), t => (0.05 + 0.95 * (t / (long - 0.22)) ** 2.4) * smooth((long - t) / 0.2));
  add(`pull_rise_${i + 1}`, mix([[rising, 9], [thump(0.42, 82, 38, 7), 0.7, long - 0.3], [reversed(debrisTrail(1.2, 7, 0, 0.9)), 0.35, 0.2]]), 0.30);
}
// Close lightning, in the order it reaches you: the snap, the crack, the body, the tail.
function bolt(crack, from, seconds, firework) {
  const rip = highpass(litter(0.16, 11, ['continuousspark', 'bfh1_breaking_03'], { speeds: [1.2, 2.1], when: x => x * 0.8 }), 1800);
  const sky = take(crack, { from, to: from + seconds });
  return mix([
    [edges(rip, 0.001, 0.05), 0.5], [highpass(take(firework), 900), 1.1 / peakOf(recording(firework)), 0.03],
    [press(highpass(sky, 45), { over: 0.09, ratio: 2.6, attack: 0.03, release: 0.3 }), 2.6, 0.035], [thump(0.7, 88, 34, 5), 0.6, 0.04]
  ], seconds + 0.03);
}
add('bolt_1', gainBy(bolt('thunder-crack-1', 0.86, 3.5, 'bang_02'), t => (0.32 + 0.68 * Math.exp(-t / 0.65)) * smooth((3.5 - t) / 1.6)), 0.40);
add('bolt_2', gainBy(bolt('thunder-crack-2', 0.74, 3.3, 'fw_01'), t => (0.36 + 0.64 * Math.exp(-t / 0.65)) * smooth((3.3 - t) / 1.5)), 0.40);
// And for the neighbours, who each get one a tenth of a second later: the crack without the sermon.
for (const [i, [name, from, firework]] of [['thunder-crack-1', 0.87, 'fw_01'], ['thunder-crack-2', 0.78, 'bang_02']].entries()) {
  add(`crack_${i + 1}`, gainBy(bolt(name, from, 1, firework), t => Math.exp(-t / 0.2) * smooth((1 - t) / 0.4)), 0.34);
}
// Lightning somebody else is getting.
for (const [i, [name, from, speed]] of [['thunder-far-1', 0.5, 0.92], ['thunder-far-2', 1.6, 1], ['thunder-far-3', 1, 0.8]].entries()) {
  const far = lowpass(highpass(take(name, { from, speed }), 55), 1500), long = Math.min(4, far.length / rate);
  add(`thunder_${i + 1}`, press(shape(far.slice(0, samples(long)), [[0, 0], [0.22, 1], [long - 1.8, 0.9], [long, 0]]), { over: 0.1, ratio: 2, attack: 0.05, release: 0.4 }), 0.20);
}
// Hail: a second and a bit of ice arriving on tin, cars and opinions.
{
  const long = 2.7, ice = mix([[even(take('hail', { from: 1.2, to: 4.2 })), 1], [even(take('hail', { from: 6.1, to: 8.9, speed: 0.84 })), 1], [even(take('hail', { from: 8.4, to: 11.8, speed: 1.2 })), 0.7]], long);
  const roofs = litter(long, 24, ['bfh1_metal_hit_01', 'bfh1_metal_hit_04', 'bfh1_metal_hit_06', 'bfh1_metal_hit_02', 'bfh1_wood_falling_02', 'bfh1_glass_breaking_02'], { speeds: [0.55, 1], when: () => (0.24 + 1.5 * random()) / long, levels: [0.3, 1] });
  const water = even(take('rain-louisiana', { to: long }));
  add('hail_1', mix([[shape(press(highpass(ice, 380), { over: 0.09, ratio: 3, attack: 0.001, release: 0.07 }), [[0, 0.05], [0.3, 0.9], [0.55, 1], [1.7, 0.9], [2.65, 0]]), 5], [roofs, 0.55], [shape(water, [[0, 0], [0.4, 1], [1.5, 0.8], [2.7, 0]]), 1.4]]), 0.32);
}
// Blast: the middle of the storm falls out. A fifth of a second of coming down, then the ground.
{
  const long = 2.7, hits = 0.19;
  const down = gainBy(lowpass(even(take('rain-greenhouse', { to: 0.4, speed: 0.9 })), t => 900 + 9000 * (t / hits) ** 2), t => (t < hits ? (t / hits) ** 1.6 : Math.exp(-(t - hits) / 0.05)));
  const water = gainBy(lowpass(mix([[even(take('rain-louisiana', { to: long })), 1], [even(take('rain-steady', { to: long })), 0.8]]), t => 1300 + 9500 * Math.exp(-t / 0.55)), t => smooth(t / 0.02) * (Math.exp(-t / 0.62) * 0.95 + 0.05) * smooth((long - hits - t) / 0.8));
  add('blast_1', mix([[down, 4], [water, 6, hits], [gust(0.82, long - hits, { top: 4200, bottom: 240, fall: 0.6, attack: 0.02 }), 8, hits], [take('cannon_02', { speed: 0.7 }), 1.0 / peakOf(recording('cannon_02')), hits], [thump(0.9, 84, 30, 4), 1, hits], [debrisTrail(long, 12, hits + 0.05, 1), 0.45]], long), 0.36);
}
// Sweep: the front goes past, left ear to right, and takes the fence with it.
{
  const long = 2.1, wall = glide(windy(0.6, 0.8), long, t => 1.24 - 0.46 * smooth((t - 0.2) / 0.75));
  const pass = t => Math.exp(-(((t - 0.52) / (t < 0.52 ? 0.24 : 0.52)) ** 2));
  add('sweep_1', mix([[gainBy(lowpass(highpass(wall, 120), t => 700 + 8200 * pass(t)), t => smooth(t / 0.03) * (0.16 + 0.84 * pass(t)) * smooth((long - t) / 0.5)), 9], [debrisTrail(long, 16, 0.24, 1.2), 0.6], [thump(0.8, 74, 34, 5), 0.6, 0.3]], long), 0.34);
}
// Burst: the same idea as Blast with no rain in it, off the front edge, into somebody's shed.
{
  const long = 2.4, hits = 0.19;
  const down = gainBy(even(take('wind-whistle', { from: 3, to: 3.6 })), t => (t < hits ? (t / hits) ** 1.8 : Math.exp(-(t - hits) / 0.05)));
  const shed = litter(long, 18, ['bfh1_wood_breaking_01', 'bfh1_wood_breaking_02', 'bfh1_wood_breaking_04', 'bfh1_wood_falling_01', 'bfh1_metal_falling_02', 'bfh1_breaking_01'], { when: () => (hits + 0.02 + 1.1 * random() ** 2) / long, speeds: [0.7, 1.1], levels: [0.3, 1] });
  add('burst_1', mix([[down, 4], [gust(1, long - hits, { top: 6500, bottom: 300, fall: 0.5, attack: 0.012 }), 11, hits], [take('cannon_01', { speed: 0.8 }), 0.9 / peakOf(recording('cannon_01')), hits - 0.05], [thump(0.8, 92, 32, 5), 0.9, hits], [shed, 0.7]], long), 0.36);
}
// Gale: three seconds of it, up through the gaps in everything.
{
  const long = 4, howl = mix([[even(glide(windy(1, 0.9), long, t => 0.8 + 0.36 * smooth(t / 1.4) - 0.24 * smooth((t - 2.6) / 1.4) + 0.05 * Math.sin(5.2 * t))), 1], [even(take('wind-texas', { from: 3, to: 8, speed: 1.1 })), 0.55]], long);
  const swell = t => smooth(t / 0.55) * (0.78 + 0.22 * Math.sin(2 * Math.PI * (0.9 * t + 0.16 * t * t))) * smooth((long - t) / 1.3);
  add('gale_1', mix([[gainBy(lowpass(highpass(howl, 130), t => 900 + 7600 * smooth(t / 0.8) * smooth((long + 0.4 - t) / 1.8)), swell), 9], [debrisTrail(long, 20, 0.3, 2.6), 0.4]], long), 0.32);
}

// ---- things in the way ----
// Splinters are most of what a microphone hears of a wall. `weight` puts the wall back.
const impact = (first, second = null, { speed = 1, also = 1, amount = 0.42, wait = 0, low = 0, high = 0, long = 1.45, release = 0.2, weight = 0 } = {}) => {
  const one = take(first, { speed }), layers = [[one, 1 / peakOf(one)]];
  if (second) { const two = take(second, { speed: also }); layers.push([two, amount / peakOf(two), wait]); }
  let output = mix(layers);
  if (low) output = lowpass(output, low);
  if (high) output = highpass(output, high);
  if (weight) output = mix([[output, 1], [take('bfh1_hit_02', { speed: 0.75 + 0.4 / (1 + weight) }), weight * 1.2, 0.008], [lowpass(take('bang_02', { from: 0.03, speed: 0.72 }), 900), weight * 0.8, 0.012]]);
  return edges(output.slice(0, samples(long)), 0.001, Math.min(release, output.length / rate * 0.5));
};
const spark = 'continuousspark';
// A transformer: the arc, then the bang, then what is left of the arc.
for (const [i, [speed, bang]] of [[1.05, 'bang_04'], [0.88, 'bang_01']].entries()) {
  const arc = take(spark, { speed }), pop = take(bang, { speed: 1.15 });
  add(`grid_snap_${i + 1}`, mix([[arc, 0.8 / peakOf(arc)], [highpass(pop, 260), 0.75 / peakOf(pop), 0.03], [take('bfh1_metal_hit_04', { speed: 0.95 }), 0.5, 0.05], [gainBy(take(spark, { speed: speed * 0.8 }), t => Math.exp(-t / 0.12)), 0.35 / peakOf(arc), 0.2]], 0.7), 0.30);
}
for (const [i, speed] of [1, 0.9].entries()) add(`grid_crackle_${i + 1}`, mix([[take(spark, { speed }), 1], [take(spark, { speed: speed * 1.2 }), 0.7, 0.19], [take(spark, { speed: speed * 0.85 }), 0.5, 0.36]], 0.72), 0.24);
const materials = {
  wood: [['bfh1_wood_breaking_01', 'bfh1_wood_falling_02', { weight: 0.35, amount: 0.34, wait: 0.045, long: 1.18 }], ['bfh1_wood_breaking_02', 'bfh1_wood_breaking_04', { weight: 0.3, speed: 0.96, also: 1.08, amount: 0.5, wait: 0.07 }]],
  metal: [['bfh1_metal_hit_04', 'bfh1_metal_falling_02', { amount: 0.4, wait: 0.055, long: 1.25, high: 90 }], ['bfh1_metal_hit_06', 'bfh1_metal_hit_01', { speed: 0.94, also: 1.06, amount: 0.34, wait: 0.05, high: 100 }]],
  glass: [['bfh1_glass_breaking_02', 'bfh1_glass_falling_01', { amount: 0.48, wait: 0.04, long: 1.2, high: 240 }], ['bfh1_glass_breaking_04', 'bfh1_glass_falling_04', { speed: 1.04, also: 0.94, amount: 0.34, wait: 0.06, high: 240 }]],
  masonry: [['bfh1_rock_breaking_03', 'bfh1_rock_falling_04', { weight: 0.6, amount: 0.46, wait: 0.06, long: 1.42, low: 6500 }], ['bfh1_falling_05', 'bfh1_rock_breaking_03', { weight: 0.5, speed: 0.92, also: 1.04, amount: 0.36, wait: 0.04, low: 6500 }]],
  concrete: [['bfh1_rock_falling_08', 'bfh1_rock_breaking_03', { weight: 0.8, speed: 0.82, also: 0.9, amount: 0.42, wait: 0.07, low: 5200 }], ['bfh1_falling_06', 'bfh1_rock_falling_08', { weight: 0.7, speed: 0.78, also: 0.86, amount: 0.52, wait: 0.05, low: 5200 }]],
  utility: [['bfh1_metal_hit_01', spark, { amount: 0.52, wait: 0.035, long: 1.1, high: 120 }], ['bfh1_metal_hit_04', spark, { speed: 0.94, also: 0.9, amount: 0.56, wait: 0.06, high: 120 }]],
  vehicle: [['bfh1_metal_falling_02', 'bfh1_rock_falling_04', { weight: 0.35, speed: 0.88, amount: 0.32, wait: 0.045 }], ['bfh1_metal_hit_06', 'bfh1_metal_falling_01', { speed: 0.86, also: 0.94, amount: 0.7, wait: 0.05 }]],
  carnival: [['bfh1_metal_hit_04', 'bfh1_wood_falling_02', { speed: 1.04, amount: 0.31, wait: 0.07 }], ['bfh1_metal_falling_02', 'bfh1_wood_breaking_01', { speed: 1.08, also: 1.02, amount: 0.34, wait: 0.06 }]],
  tree: [['bfh1_wood_breaking_04', 'bfh1_wood_falling_01', { weight: 0.3, speed: 0.9, amount: 0.6, wait: 0.085 }], ['bfh1_wood_breaking_02', 'bfh1_wood_breaking_01', { weight: 0.25, speed: 0.8, also: 0.92, amount: 0.38, wait: 0.07 }]],
  roof: [['bfh1_metal_falling_02', 'bfh1_wood_breaking_01', { weight: 0.2, speed: 1.02, amount: 0.3, wait: 0.035 }], ['bfh1_metal_hit_06', 'bfh1_metal_falling_01', { speed: 0.96, also: 1.08, amount: 0.6, wait: 0.05 }]]
};
for (const [family, pair] of Object.entries(materials)) pair.forEach(([first, second, how], i) => add(`material_${family}_${i + 1}`, impact(first, second, how), 0.24));
// A landmark takes longer to come down than a shop does.
for (const [i, [boom, lead, speed]] of [['cannon_01', 'bfh1_falling_04', 0.72], ['cannon_04', 'bfh1_falling_05', 0.62]].entries()) {
  const long = 3, first = take(lead, { speed });
  const rest = litter(long, 34, ['bfh1_breaking_01', 'bfh1_breaking_03', 'bfh1_falling_01', 'bfh1_falling_05', 'bfh1_falling_06', 'bfh1_metal_falling_01', 'bfh1_wood_falling_01', 'bfh1_wood_breaking_04', 'bfh1_rock_falling_01', 'bfh1_rock_falling_03', 'bfh1_glass_falling_02', 'bfh1_misc_02'], { when: () => (0.05 + 2.1 * random() ** 1.7) / long, speeds: [0.6, 1.05], levels: [0.2, 1] });
  const ground = lowpass(take('thunder-crack-1', { from: 0.9, to: 4, speed: 0.95 }), 260);
  add(`collapse_${i + 1}`, gainBy(mix([[first, 1 / peakOf(first)], [take(boom, { speed: 0.72 }), 0.85 / peakOf(recording(boom))], [press(rest, { over: 0.2, ratio: 2 }), 0.8], [ground, 0.9 / peakOf(ground), 0.04], [thump(1, 70, 30, 4), 0.7, 0.05]], long), t => smooth((long - t) / 0.9)), 0.32);
}

// The wheel at the fair, the water tower: steel, which complains first.
{
  const long = 3.4, groan = take('bfh1_metal_falling_01', { speed: 0.42 }), boom = take('cannon_04', { speed: 0.66 });
  const parts = litter(long, 22, ['bfh1_metal_falling_02', 'bfh1_metal_hit_02', 'bfh1_metal_hit_04', 'bfh1_metal_hit_06', 'bfh1_metal_falling_01', 'bfh1_misc_02'], { when: () => (0.3 + 2.2 * random() ** 1.3) / long, speeds: [0.48, 0.95], levels: [0.25, 1] });
  const ground = lowpass(take('thunder-crack-2', { from: 0.8, to: 4, speed: 0.95 }), 260);
  add('wreck_1', gainBy(mix([[groan, 1 / peakOf(groan)], [take('bfh1_metal_hit_02', { speed: 0.5 }), 0.9, 0.42], [press(parts, { over: 0.2, ratio: 2 }), 0.95], [boom, 0.8 / peakOf(boom), 0.5], [ground, 0.8 / peakOf(ground), 0.52], [thump(1, 74, 31, 4), 0.7, 0.5]], long), t => smooth((long - t) / 0.9)), 0.32);
}

// ---- everybody else ----
add('siren_1', shape(highpass(take('siren-test', { from: 0.5 }), 180), [[0, 0], [0.25, 1], [3.3, 1], [4.45, 0]]), 0.2);
add('siren_2', shape(highpass(take('siren-whelen', { from: 0.4 }), 240), [[0, 0], [0.4, 0.8], [3, 1], [4.5, 0]]), 0.2);
add('moo_1', edges(highpass(take('cow-1', { to: 1.98 }), 110), 0.03, 0.12), 0.24);
add('moo_2', edges(highpass(take('cow-1', { to: 1.98, speed: 0.84 }), 100), 0.03, 0.12), 0.24);
for (const [i, from] of [0.95, 4.05].entries()) {
  const wave = take('wave-break', { from, to: from + 1.1, speed: 0.86 });
  add(`splash_${i + 1}`, mix([[gainBy(wave, t => smooth(t / 0.012) * Math.exp(-t / 0.3)), 1 / peakOf(wave)], [thump(0.3, 150, 60, 12), 0.35]], 1.1), 0.24);
}
// The opening: about six seconds of nothing being wrong.
{
  const long = 6.8, song = mix([[take('birds'), 1], [take('birds', { from: 0.4 }), 1, 2.6]]), crow = lowpass(take('rooster', { from: 0.22, to: 2 }), 5200);
  const hens = take('hen-chatter', { from: 0.1, to: 4.8 });
  add('morning_1', shape(mix([[highpass(song, 500), 0.32 / peakOf(song)], [crow, 0.6 / peakOf(crow), 1.1], [crow, 0.12 / peakOf(crow), 1.36], [highpass(hens, 260), 0.4 / peakOf(hens), 2.4]], long), [[0, 0], [0.5, 1], [4.6, 1], [6.8, 0]]), 0.13);
}
add('hen_1', shape(highpass(take('hen-cackle', { from: 0.78, to: 3 }), 240), [[0, 0], [0.03, 1], [1.7, 0.9], [2.2, 0]]), 0.18);
// Swallow, then "ah". Slowed down, because it is a large cow.
add('sip_1', shape(highpass(take('coffee', { to: 1.6, speed: 0.86 }), 120), [[0, 1], [1.2, 1], [1.84, 0]]), 0.17);
{
  // Sold: a till. The bell is worked out rather than recorded, the drawer is a real one.
  const bell = new Float64Array(samples(0.95));
  for (const [at, base] of [[0, 1760], [0.085, 2217]]) for (const [partial, amount, fall] of [[1, 1, 5], [2.76, 0.5, 9], [5.4, 0.22, 16]]) for (let i = samples(at); i < bell.length; i++) { const t = i / rate - at; bell[i] += Math.sin(2 * Math.PI * base * partial * t) * amount * Math.exp(-t * fall) * smooth(t / 0.001); }
  add('sale_1', mix([[bell, 0.4], [take('bfh1_metal_hit_01', { speed: 1.3 }), 0.5, 0.02], [take('bfh1_metal_hit_04', { speed: 0.9 }), 0.35, 0.16]], 0.95), 0.18);
  const tick = new Float64Array(samples(0.065));
  for (let i = 0; i < tick.length; i++) { const t = i / rate; tick[i] = Math.sin(2 * Math.PI * (680 * t - 1900 * t * t)) * Math.exp(-t * 55); }
  add('click_1', tick, 0.13);
}

// ---- the fair ----
// The band organ on the carousel, worked out pipe by pipe. The waltz was written for this game: nobody
// recorded it and nobody else has it. It is kept to one tune because one tune is what a fairground has.
// The game plays it faster as a ride speeds up, so it goes sharp too, the way the real ones do.
{
  const beat = 60 / 168, bars = 24, size = samples(bars * 3 * beat), out = new Float64Array(size), chiff = new Float64Array(samples(0.03));
  for (let i = 0; i < chiff.length; i++) chiff[i] = (random() * 2 - 1) * Math.exp(-i / rate / 0.007);
  const steps = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = note => 440 * 2 ** ((steps[note[0]] + (note.includes('b') ? -1 : note.includes('#') ? 1 : 0) + 12 * Number(note.slice(-1)) - 57) / 12);
  // One pipe, blown for a while. Whatever is still sounding at the end of the loop goes round to the start of it.
  const pipe = (pitch, at, beats, amount, stops, { attack = 0.012, release = 0.045, breath = 0.05, shake = 0.004 } = {}) => {
    const start = Math.round(at * beat * rate), held = samples(beats * beat), tail = samples(release);
    for (let i = 0; i < held + tail; i++) {
      const t = i / rate, open = Math.min(1, t / attack) * (i > held ? 1 - (i - held) / tail : 1), turn = 2 * Math.PI * pitch * (t + shake / 35 * Math.sin(2 * Math.PI * 5.6 * t));
      let v = 0; for (const [of, much] of stops) v += much * Math.sin(of * turn);
      out[(start + i) % size] += amount * (v * open + (i < chiff.length ? chiff[i] * breath : 0));
    }
  };
  const bell = (pitch, at, amount) => {
    const start = Math.round(at * beat * rate);
    for (let i = 0; i < samples(0.9); i++) { const t = i / rate; out[(start + i) % size] += amount * (Math.sin(2 * Math.PI * pitch * t) * Math.exp(-t * 5) + 0.45 * Math.sin(2 * Math.PI * pitch * 2.76 * t) * Math.exp(-t * 11) + 0.2 * Math.sin(2 * Math.PI * pitch * 5.4 * t) * Math.exp(-t * 24)); }
  };
  const drum = (signal, at, amount) => { const start = Math.round(at * beat * rate); for (let i = 0; i < signal.length; i++) out[(start + i) % size] += signal[i] * amount; };
  const flute = [[1, 1], [2, 0.44], [3, 0.24], [4, 0.12], [5, 0.06]], reed = [[1, 0.55], [2, 0.8], [3, 0.7], [4, 0.5], [5, 0.32], [6, 0.2], [7, 0.12]], stopped = [[1, 1], [2, 0.12], [3, 0.42], [5, 0.16]], chord = [[1, 1], [2, 0.36], [3, 0.2], [4, 0.07]];
  // Written out by the bar. A tilde is a note the player cannot leave alone.
  const tune = `C6 1 B5 .5 C6 .5 A5 1|F5 1.5 G5 .5 A5 1|Bb5 1 A5 .5 Bb5 .5 G5 1|E5~ 2 C5 1|D5 .5 E5 .5 F5 .5 G5 .5 A5 .5 B5 .5|C6 1 E6 1 D6 1|C6 1 A5 .5 C6 .5 F6 1|C6~ 2 - 1
    |C6 1 B5 .5 C6 .5 A5 1|Eb6 1.5 D6 .5 C6 1|D6 1 C#6 .5 D6 .5 Bb5 1|Db6 1.5 C6 .5 Bb5 1|A5 1 C6 1 F6 1|E6 .5 D6 .5 C6 .5 Bb5 .5 G5 .5 E5 .5|F5 1 A5 .5 C6 .5 F6 1|F5 1 - 1 A5 .5 C6 .5
    |D6~ 2 F6 1|D6 1 C6 1 Bb5 1|C6~ 2 A5 1|F5 2 - 1|Bb5 1 D6 1 G6 1|F6 .5 E6 .5 D6 .5 C6 .5 Bb5 .5 G5 .5|A5 1 C6 1 A5 1|G5 1 E5 .5 G5 .5 Bb5 1`;
  const under = '-|-|-|-|-|-|-|-|A4 3|C5 3|Bb4 2 D5 1|Db5 3|C5 3|Bb4 1 C5 1 Bb4 1|A4 3|A4 1|F4 1 Bb4 1 D5 1|F5 3|A4 1 C5 1 F5 1|A4 2|G4 2 Bb4 1|Bb4 3|C5 3|E4 1 G4 1 Bb4 1';
  const chords = { F: ['C4', 'F4', 'A4'], C: ['Bb3', 'E4', 'G4'], S: ['C4', 'Eb4', 'A4'], B: ['Bb3', 'D4', 'F4'], M: ['Bb3', 'Db4', 'F4'], G: ['Bb3', 'D4', 'G4'] };
  const roots = { F: ['F2', 'C3'], C: ['C3', 'G2'], S: ['F2', 'C3'], B: ['Bb2', 'F2'], M: ['Bb2', 'F2'], G: ['G2', 'D3'] };
  const each = (part, play) => part.split('|').forEach((bar, n) => { let at = n * 3; const words = bar.trim().split(/\s+/); for (let i = 0; i + 1 < words.length; i += 2) { const long = Number(words[i + 1]); if (words[i] !== '-') play(words[i], at, long, n); at += long; } });
  each(tune, (word, at, long, bar) => {
    const note = word.replace('~', ''), pitch = hz(note), notes = [];
    if (word.includes('~')) for (let k = 0; k < long * 4; k++) notes.push([k % 2 ? pitch * 2 ** ((note[0] === 'E' ? 1 : 2) / 12) : pitch, at + k / 4, 0.25]); else notes.push([pitch, at, long * 0.9]);
    for (const [f, when, held] of notes) { pipe(f, when, held, 0.5, flute); pipe(f * 2 ** (8 / 1200), when, held, 0.3, flute, { breath: 0 }); pipe(f * 2, when, held, 0.13, chord, { breath: 0.1 }); }
    if (at % 3 === 0 || bar > 15) bell(pitch * 2, at, 0.3);
  });
  each(under, (note, at, long) => pipe(hz(note), at, long * 0.94, 0.17, reed, { attack: 0.03, release: 0.07 }));
  const boom = thump(0.2, 92, 52, 15), hiss = highpass(Float64Array.from({ length: samples(0.26) }, () => random() * 2 - 1), 5200), rattle = bandpass(Float64Array.from({ length: samples(0.11) }, () => random() * 2 - 1), 2100, 0.6);
  const cymbal = gainBy(hiss, t => Math.exp(-t * 19)), snare = gainBy(rattle, t => Math.exp(-t * 42));
  [...'FFCCCCFFFSBMFCFFBBFFGCFC'].forEach((name, bar) => {
    const at = bar * 3, low = hz(roots[name][bar % 2]);
    pipe(low, at, 0.8, 0.34, stopped, { attack: 0.02 }); pipe(low * 2, at, 0.7, 0.24, stopped);
    for (const when of [1, 2]) { for (const note of chords[name]) pipe(hz(note), at + when, 0.36, 0.17, chord, { attack: 0.008, release: 0.03 }); drum(snare, at + when, 0.24); }
    drum(boom, at, 0.4); drum(cymbal, at, bar % 8 ? 0.1 : 0.2);
    if (bar % 8 === 7) for (let k = 0; k < 8; k++) drum(snare, at + 1 + k / 4, 0.1 + k * 0.03);
  });
  // A wooden front with a tent behind it.
  const front = round(out, s => { const near = lowpass(highpass(s, 170), 7400); return mix([[near, 1], [bandpass(near, 1900, 0.6), 0.45], [near, 0.2, 0.031], [lowpass(near, 3200), 0.16, 0.052], [lowpass(near, 2400), 0.1, 0.089]], s.length / rate); });
  addLoop('music_fairground', round(front, s => press(s, { over: 0.2, ratio: 2 })), 0.17);
}

// -------------------------------------------------------------- one long file
// It opens with a tick at a known time. The play page carries this as an MP3, decoders
// disagree about how much silence they leave in front of one, and the game measures
// where the tick turned up. A loop is written with a little more of itself on either
// side, so that neither the join nor the packing puts a gap in the weather.
const tickAt = 0.1, gap = 0.1, margin = 0.08;
const manifest = {
  sampleRate: rate, tick: tickAt, generatedBy: 'scripts/generate-storm-audio.mjs', revision: 3,
  recordedSources: catalogue.recordings.map(({ title, author, license, page, files: used }) => ({ title, author, license, page, files: used })), clips: {}
};
const parts = [];
let cursor = tickAt + gap;
for (const [name, signal] of clips) {
  const looped = loops.has(name), body = looped ? mix([[signal.slice(signal.length - samples(margin)), 1, 0], [signal, 1, margin], [signal.slice(0, samples(margin)), 1, margin + signal.length / rate]]) : signal;
  parts.push([body, cursor]);
  manifest.clips[name] = { offset: Number((cursor + (looped ? margin : 0)).toFixed(6)), duration: signal.length / rate, ...(looped ? { loop: true } : {}) };
  cursor += body.length / rate + gap;
}
const sprite = new Float64Array(samples(cursor));
sprite[samples(tickAt)] = 0.95;
for (const [body, at] of parts) sprite.set(body, Math.round(at * rate));

const wav = Buffer.alloc(44 + sprite.length * 2);
wav.write('RIFF', 0, 'ascii'); wav.writeUInt32LE(36 + sprite.length * 2, 4); wav.write('WAVEfmt ', 8, 'ascii');
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36, 'ascii'); wav.writeUInt32LE(sprite.length * 2, 40);
for (let i = 0; i < sprite.length; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sprite[i])) * 32767), 44 + i * 2);

const credit = pack => `- **${pack.title}**, ${pack.author}, ${pack.license}. ${pack.page}\n  Used for: ${pack.used}.${pack.via ? ` Copy taken from ${pack.via}` : ''}`;
await mkdir(audioDir, { recursive: true });
await writeFile(path.join(audioDir, 'storm-feel-sprite.wav'), wav);
await writeFile(path.join(audioDir, 'storm-feel-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
await writeFile(path.join(audioDir, 'LICENSE.md'), `# Severe Weather Warning: where the sounds come from

Every recording below was released by its author under Creative Commons Zero (CC0 1.0):
free to use, change and sell, with no credit owed. They are credited anyway.
(ESC-50 as a whole is a non-commercial collection. It lists the terms of each clip
separately, and only clips it lists as CC0 were taken from it.)
The files themselves are in \`assets/sounds\`; \`scripts/generate-storm-audio.mjs\` cuts,
layers and levels them into the game's one sound file.

${catalogue.recordings.map(credit).join('\n')}

The low thumps, the button click, the till bell and the fairground waltz
(\`music_fairground\`) are worked out by the same script. The waltz is an original tune.
`, 'utf8');
console.log(`Built ${clips.size} storm sounds from ${files.size} recordings: ${(sprite.length / rate).toFixed(1)} s, ${(wav.length / 1048576).toFixed(2)} MiB.`);
