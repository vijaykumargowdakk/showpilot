// showpilot check <cut>: loads the config and the cut, and lists the chapters with their lines and a length estimate.
// It opens no browser, so it is quick, and CI can run it to catch a broken config or cut.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadConfig, loadCut, musicOf, videoOf } from '../config';
import { formatLength, readBrief } from '../guide/brief';
import { PROJECT } from '../paths.mjs';
import { geometryFor } from '../video/geometry';
import { beatsNeeded, cleanText } from '../video/subtitles';
import { THEME_BPM } from '../video/theme';
import { beatLength, beatSeconds, chapterBeats, lineSeconds, narratedLines } from '../recorder/script';

const config = await loadConfig();
const cut = await loadCut(process.argv[2]);
const problems: string[] = [];

console.log(`${cut.title} (${cut.id})${cut.silent ? ', silent: paced for reading, with an .srt' : ''}`);
const music = musicOf(config);
const video = videoOf(config, cut);
const { OUT } = geometryFor(video.layout);
const k = video.size === '4k' ? 2 : 1;
console.log(
  `App: ${config.app.serve ? `serves ${config.app.serve}` : config.app.url}   Brand: ${config.brand.name}` +
    `   Video: ${OUT.w * k}×${OUT.h * k}, ${video.layout}, ${video.style} style` +
    `   Music: ${music ? path.relative(PROJECT, music.file) : config.music === false || video.style === 'classic' ? 'none' : 'built-in'}\n`,
);
let total = 0;
cut.chapters.forEach((c, i) => {
  const lines = c.beats.filter((b) => b.say);
  // A cut timed to music knows its exact length: each beat's musical length, or a recorded chapter's `fit`.
  const seconds = cut.tempo
    ? c.kind !== 'scene' && chapterBeats(c)
      ? chapterBeats(c)! * beatSeconds(cut)
      : c.beats.reduce((n, b) => n + beatLength(cut, b), 0)
    : lines.reduce((n, b) => n + lineSeconds(cut, b.say!) + 0.65, 0);
  total += seconds;
  const kind = c.kind === 'scene' ? `scene: ${c.scene}${c.broll ? ' + b-roll' : ''}` : c.kind === 'web' ? `web: ${c.url}` : 'app';
  console.log(`  ${String(i + 1).padStart(2)}. ${c.title.padEnd(44)} ${String(lines.length).padStart(3)} lines  ~${Math.round(seconds)} s   (${kind})`);
  if (c.kind === 'scene' && !c.scene) problems.push(`chapter ${i + 1}: a scene needs a kind (kinetic, badges or cta)`);
  if (c.kind === 'web' && !c.url) problems.push(`chapter ${i + 1}: a web chapter needs a url`);
  if (c.scene === 'badges' && !c.props?.badges?.length) problems.push(`chapter ${i + 1}: a badges scene needs props.badges`);
  if (c.scene === 'cards' && !c.props?.cards?.length) problems.push(`chapter ${i + 1}: a cards scene needs props.cards`);
  if ((c.scene === 'terminal' || c.scene === 'code') && !c.props?.lines?.length) problems.push(`chapter ${i + 1}: a ${c.scene} scene needs props.lines`);
  if (c.scene === 'formats' && (!c.broll || !c.props?.formats?.length)) problems.push(`chapter ${i + 1}: a formats scene needs a broll and props.formats`);
  if (cut.tempo && c.kind === 'scene' && c.beats.some((b) => !b.beats)) problems.push(`chapter ${i + 1}: in a cut with a tempo, give every scene beat a length in beats (beats: 4)`);
  // A line with more words than its beats can show piles its last words up at the end, where they flash by.
  if (cut.tempo && c.kind === 'scene')
    c.beats.forEach((b, j) => {
      const need = b.say && b.beats ? beatsNeeded(b.say) : 0;
      if (need > b.beats!) console.log(`      ~ beat ${j + 1} ("${cleanText(b.say!).slice(0, 40)}") has more words than ${b.beats} beats can show; give it beats: ${need}, or fewer words`);
    });
  if (cut.tempo && c.kind !== 'scene' && !chapterBeats(c)) console.log(`      ~ its length comes from the recording, rounded up to whole beats; give it fit: <beats> (or beats on every beat) to set it`);
  if (!cut.tempo && (c.fit || c.beats.some((b) => b.beats))) problems.push(`chapter ${i + 1}: beats and fit are counted in musical beats; set tempo: { bpm } on the cut`);
});
if (cut.tempo && !music && config.music !== false && video.style === 'launch' && cut.tempo.bpm !== THEME_BPM) problems.push(`tempo is ${cut.tempo.bpm} BPM but the built-in music is ${THEME_BPM}: set tempo: { bpm: ${THEME_BPM} }, or your own music`);
if (!cut.silent && !config.voice) problems.push('this cut is narrated but showpilot.config.ts has no voice (or make the cut silent: true)');
if (cut.thumbnail && !cut.chapters[cut.thumbnail.chapter - 1]) problems.push(`thumbnail.chapter ${cut.thumbnail.chapter} does not exist`);
console.log(
  cut.tempo
    ? `\n${narratedLines(cut).length} lines, ${Math.floor(total / 60)} min ${Math.round(total % 60)} s at ${cut.tempo.bpm} BPM (${Math.round(total / beatSeconds(cut))} beats)`
    : `\n${narratedLines(cut).length} lines, about ${Math.floor(total / 60)} min ${Math.round(total % 60)} s before actions are timed`,
);
// The brief's target length: more than 20% off is worth a rewrite before recording.
const briefFile = path.join(PROJECT, 'cuts', `${cut.id}.brief.md`);
if (existsSync(briefFile)) {
  const brief = readBrief(readFileSync(briefFile, 'utf8'));
  const off = total / brief.length - 1;
  const target = `the brief's ${formatLength(brief.length)}`;
  if (Math.abs(off) > 0.2) console.log(`  ~ ${Math.round(Math.abs(off) * 100)}% ${off > 0 ? 'longer' : 'shorter'} than ${target}: ${off > 0 ? 'trim lines or chapters' : 'add a moment or two'}, or change the brief`);
  else console.log(`  ok  close to ${target} (${brief.tone}, ${brief.purpose})`);
}
for (const p of problems) console.log(`  ! ${p}`);
process.exit(problems.length ? 1 : 0);
