// [SW:BUILD:PACKED]
// Packs the finished standard build (www/) into ONE page for the play link.
//
// Why it exists: the play page has to open from a single URL with nothing beside
// it. In December 2026 it was made by hand-editing a second, packed copy, and the
// real game ended up living only there while the source stayed three months old.
// This script exists so that cannot happen again: it never edits the game. It only
//   1. moves the files www/index.html would have loaded into the page,
//   2. adds the art viewer from playtests/preview-deck.html (open the page with
//      #look on the end of its address to use it),
//   3. gives the page its own save slots, so testing never touches a real save.
//
// Run `pnpm run build:playtest`. Output: qa-artifacts/playtest/index.html.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const www = path.join(projectRoot, 'www');
const outputDir = path.join(projectRoot, 'qa-artifacts', 'playtest');
let html = await readFile(path.join(www, 'index.html'), 'utf8');

function swap(from, to, times = 1) {
  const found = html.split(from).length - 1;
  if (found !== times) throw new Error(`Expected ${times} of ${JSON.stringify(from.slice(0, 80))}, found ${found}.`);
  html = html.split(from).join(to);
}

// 1. Everything the page would have fetched.
const files = {};
for (const dir of ['assets/models', 'assets/art', 'assets/news']) {
  for (const name of (await readdir(path.join(www, dir))).sort()) {
    files[`${dir}/${name}`] = (await readFile(path.join(www, dir, name))).toString('base64');
  }
}
files['audio/storm-feel-manifest.json'] = (await readFile(path.join(www, 'audio', 'storm-feel-manifest.json'))).toString('base64');
const sprite = path.join(www, 'audio', 'storm-feel-sprite.wav');
// The browser reads the format from the bytes, so the packed copy can be an MP3 under
// the same name: 11 MB of WAV becomes under 2. It was Opus until it was remembered that
// an iPhone from before iOS 18.4 cannot open one and plays the whole game in silence.
// An MP3 starts late by an amount no two browsers agree on; alignStormAudio() in the
// game measures that and takes it off again.
let sound;
const pressed = path.join(await mkdtemp(path.join(tmpdir(), 'storm-sound-')), 'sprite.mp3');
try {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', sprite, '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', pressed]);
  sound = await readFile(pressed);
} catch {
  console.warn('ffmpeg is not available; packing the WAV as it is.');
  sound = await readFile(sprite);
} finally {
  await rm(path.dirname(pressed), { recursive: true, force: true });
}
files['audio/storm-feel-sprite.wav'] = sound.toString('base64');

const packed = `<script>
/* [SW:BUILD:PACKED] every file this page needs, so it can be opened on its own */
globalThis.__SW_PACKED__=(()=>{const files=${JSON.stringify(files)};
const bytes=name=>{if(!files[name])return null;const text=atob(files[name]),out=new Uint8Array(text.length);for(let i=0;i<text.length;i++)out[i]=text.charCodeAt(i);return out.buffer};
return {preview:location.hash==='#look',bytes,dataUrl:name=>'data:image/webp;base64,'+files[name],response:async name=>{const body=bytes(name);if(!body)throw new Error('Not packed: '+name);return new Response(body)}}})();
</script>
`;
const GAME = '<script>\n// =============================================================================\n// SEVERE WEATHER 3D -- gameplay source of truth\n';
swap(GAME, packed + GAME);

for (const font of (await readdir(path.join(www, 'fonts'))).sort()) {
  swap(`url('./fonts/${font}')`, `url('data:font/woff2;base64,${(await readFile(path.join(www, 'fonts', font))).toString('base64')}')`);
}

const shell = (await readFile(path.join(www, 'modern', 'modern-shell.js'), 'utf8')).replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n');
if (shell.includes('</script')) throw new Error('The modern shell contains a closing script tag.');
swap('<script type="module" src="./modern/modern-shell.js"></script>', `<script type="module">\n${shell}</script>`);

// 2. The art viewer.
const deck = await readFile(path.join(projectRoot, 'playtests', 'preview-deck.html'), 'utf8');
const end = html.lastIndexOf('</body>');
html = html.slice(0, end) + deck + html.slice(end);
html = html.replace(/<title>[^<]*<\/title>/, '<title>Severe Weather Warning | Lincoln County - Blue Creek</title>');

// 3. Its own save slots.
html = html.replaceAll('severe_weather_', 'ridge_demo_');

// The app's name and icons have to sit beside the page: phones will not take them from
// inside it. Without them the game still runs, but Android will not install it and the
// iPhone icon is a screenshot.
const ICON = '<link rel="apple-touch-icon" href="./apple-touch-icon.png">';
if (!html.includes(ICON)) throw new Error('The page lost its iPhone icon.');
const outside = html.replace(ICON, '').replace("link.href = './manifest.webmanifest'", '').match(/(?:src|href)=["']\.{0,2}\/[^"']+|url\(['"]?\.{0,2}\/[^)]+/g);
if (outside) throw new Error(`The page still points at files beside it: ${outside.slice(0, 3).join(', ')}`);

await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, 'index.html'), html, 'utf8');
for (const name of await readdir(path.join(projectRoot, 'assets', 'brand'))) await copyFile(path.join(www, name), path.join(outputDir, name));
console.log(`Packed play page: qa-artifacts/playtest/index.html (${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB, ${Object.keys(files).length} files inside, sha256 ${createHash('sha256').update(html).digest('hex')})`);
