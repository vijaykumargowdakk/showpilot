// End-to-end check, run by CI: records examples/hello's `scenes` cut (every scene kind and a recorded chapter), renders
// a still from the middle of each chapter and the whole video, and fails if a stage fails, a still is blank, or the
// video's length, size or audio is wrong. Needs ffmpeg and the browser (`node bin/showpilot.mjs setup-browser`).
//   node scripts/e2e.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const project = path.join(root, 'examples', 'hello');
const out = path.join(project, 'out', 'scenes');

function run(...args) {
  console.log(`\n$ showpilot ${args.join(' ')}`);
  const r = spawnSync(process.execPath, [path.join(root, 'bin', 'showpilot.mjs'), ...args, '--project', project], { stdio: 'inherit' });
  if (r.status !== 0) fail(`showpilot ${args[0]} failed`);
}

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

/** ffprobe's answer for one field of one stream. */
const probe = (file, entries) => spawnSync('ffprobe', ['-v', 'error', ...entries, '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }).stdout.trim();

/**
 * The brightest point of an image (0–255). The background alone (dark navy, a soft glow, a dot grid) stays under about
 * 70; any text or app window reaches well over 150, so a scene that draws nothing shows up as a low value.
 */
function brightest(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-vf', 'format=gray,signalstats,metadata=print', '-f', 'null', '-'], { encoding: 'utf8' });
  return Number(/signalstats\.YMAX=([\d.]+)/.exec(r.stderr)?.[1] ?? 0);
}

run('check', 'scenes');
run('record', 'scenes');

// A frame 70% of the way into every chapter, once its words have landed, from the plan the render writes.
run('render', 'scenes', '--still', '1');
const plan = JSON.parse(readFileSync(path.join(out, 'render.json'), 'utf8'));
let at = 0;
const frames = plan.chapters.map((c) => {
  const f = at + Math.floor(c.frames * 0.7);
  at += c.frames;
  return f;
});
run('render', 'scenes', '--still', frames.join(','));
plan.chapters.forEach((c, i) => {
  const file = path.join(out, 'stills', `${frames[i]}.png`);
  if (!existsSync(file)) fail(`no still for chapter ${i + 1} (${c.title})`);
  const size = probe(file, ['-show_entries', 'stream=width,height']).split('\n').join('×');
  const light = brightest(file);
  console.log(`  ✓ ${c.title.padEnd(14)} ${(c.kind === 'scene' ? c.scene : 'recorded').padEnd(9)} ${size}  brightest ${light}`);
  if (size !== '1920×1080') fail(`chapter ${i + 1} (${c.title}) rendered at ${size}`);
  if (light < 150) fail(`chapter ${i + 1} (${c.title}) rendered only the background (brightest point ${light})`);
});

run('render', 'scenes');
const video = path.join(out, 'scenes.mp4');
const seconds = Number(probe(video, ['-show_entries', 'format=duration']));
const expected = plan.frames / plan.fps;
const audio = probe(video, ['-select_streams', 'a', '-show_entries', 'stream=codec_type']);
console.log(`\n  video: ${seconds.toFixed(2)} s (planned ${expected.toFixed(2)} s), audio: ${audio || 'none'}`);
if (Math.abs(seconds - expected) > 0.1) fail(`the video is ${seconds} s, planned ${expected} s`);
if (audio !== 'audio') fail('the video has no audio (expected the built-in music and sound effects)');
console.log('\n✓ end to end: every scene rendered, and the video has the planned length and its soundtrack');
