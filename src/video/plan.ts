// Turns a recorded cut into out/<cut>/render.json for the Remotion compositions: per-frame camera and cursor,
// click ripples, keycaps, callouts, narration clips and timed captions. Everything is in frames at 60 fps.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cameraTrack, type TimelineEvent } from './camera';
import type { Config } from '../config';
import type { Cut, SceneKind, SceneProps, Transition } from '../recorder/script';
import { OUT } from '../paths.mjs';
import { beatId, beatSeconds, chapterBeats, readSeconds, sceneTiming, tempoSeconds, voiceoverId } from '../recorder/script';
import { spread, terminalTimeline } from './motion';
import { FPS, geometryFor, type Geometry, type Layout } from './geometry';
import { writeSfx } from './sfx';
import { beatCaptions, cleanText, estimateCaptions, type Caption } from './subtitles';

type Voice = Record<string, { file: string; duration: number; captions: Caption[] }>;
export type Timeline = { title: string; duration: number; viewport?: { width: number; height: number }; shots: { t: number; file: string }[]; events: (TimelineEvent & { id?: string; keys?: string[]; text?: string })[] };

export type CursorKind = 0 | 1; // 0 arrow, 1 grab
/** The synthesized sound effects (see sfx.ts). */
export type SfxKind = 'whoosh' | 'impact' | 'click' | 'tick' | 'pop';
export type ChapterPlan = {
  title: string;
  /** 'capture' shows recorded screenshots; 'scene' is drawn (kinetic text, standards badges, closing card). */
  kind: 'capture' | 'scene';
  scene?: SceneKind;
  props?: SceneProps;
  /** Speed-up of a capture (speed-run), shown with a timer. */
  speed?: number;
  /** Every narrated word with its frame, for scenes that react to what is said. */
  words?: { w: string; f: number }[];
  /** Folder of the chapter's screenshots, relative to out/. */
  dir: string;
  files: string[];
  /** Index into files for every frame. */
  shot: number[];
  frames: number;
  /** s, x, y per frame */
  cam: number[];
  /** x, y, opacity, pressed (0/1), kind per frame */
  cursor: number[];
  ripples: { f: number; x: number; y: number }[];
  keys: { f: number; keys: string[] }[];
  callouts: { f: number; to: number; box: { x: number; y: number; width: number; height: number }; text: string }[];
  /** Narration clips: the frame each starts on and its length in seconds. */
  audio: { f: number; src: string; d: number }[];
  phrases: { f: number; to: number; words: { w: string; f: number }[] }[];
  /** Each line's text and the frame it starts on, for the script and subtitle files. */
  lines: { f: number; text: string }[];
  /** The window's title bar text for this chapter: the site's host for web chapters (else the brand's). */
  window?: string;
  /** Number shown in the chapter title (recorded chapters of cuts with chapterTitles). */
  number?: number;
  transition?: Transition;
  tilt?: number;
  headline?: string;
  /** Sound effects in this chapter: frame, kind and gain (0–1). */
  sfx?: { f: number; kind: SfxKind; gain: number }[];
};
/** What the renderer needs from the config: the name and colours, the logo (copied to out/_brand) and links. */
export type Brand = Config['brand'] & { logoFile?: string; windowTitle?: string };
export type RenderPlan = {
  cut: string;
  fps: number;
  frames: number;
  silent?: boolean;
  chapterTitles?: boolean;
  /** The video's layout (see geometry.ts); plans written before layouts existed are landscape. */
  layout?: Layout;
  brand: Brand;
  chapters: ChapterPlan[];
  /** Only in plans written by `showpilot studio`: the music to preview in the browser (renders mix it with ffmpeg). */
  music?: { src: string; volume: number };
  /** The music's tempo, for scenes that pulse on the beat. */
  tempo?: { bpm: number };
  /** 'launch' draws the dot-grid background; the planner has already applied the style's defaults. */
  style?: 'launch' | 'classic';
};

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

function cursorTrack(events: Timeline['events'], frames: number): number[] {
  const samples = events.filter((e) => e.type === 'move' || e.type === 'down' || e.type === 'up') as { t: number; type: string; x: number; y: number }[];
  const out: number[] = [];
  if (!samples.length) return Array.from({ length: frames * 5 }, () => 0);
  let i = 0;
  let pos = { x: samples[0].x, y: samples[0].y };
  const vel = { x: 0, y: 0 };
  const omega = 30;
  const dt = 1 / FPS;
  let pressed = false;
  let grab = false;
  let lastMove = -Infinity;
  let opacity = 0;
  const drags = events.filter((e) => e.type === 'drag').map((e) => e.t);
  for (let f = 0; f < frames; f++) {
    const t = f / FPS;
    while (i + 1 < samples.length && samples[i + 1].t <= t) {
      i++;
      const s = samples[i];
      if (s.type === 'down') pressed = true;
      if (s.type === 'up') {
        pressed = false;
        grab = false;
      }
      if (s.type === 'move') lastMove = s.t;
    }
    if (drags.some((d) => d <= t && t - d < 0.05)) grab = true;
    const a = samples[i];
    const b = samples[i + 1];
    let target = { x: a.x, y: a.y };
    if (t < samples[0].t) target = { x: samples[0].x, y: samples[0].y };
    else if (b && b.t - a.t < 0.15) {
      const p = (t - a.t) / (b.t - a.t);
      target = { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
    }
    for (const k of ['x', 'y'] as const) {
      vel[k] += (omega * omega * (target[k] - pos[k]) - 2 * omega * vel[k]) * dt;
      pos = { ...pos, [k]: pos[k] + vel[k] * dt };
    }
    // Visible while moving or pressed; fades out after a couple of idle seconds, like Screen Studio.
    const active = t >= samples[0].t - 0.2 && (pressed || t - lastMove < 2.4 || (i === 0 && t < samples[0].t + 2.4));
    opacity = active ? Math.min(1, opacity + dt / 0.15) : Math.max(0, opacity - dt / 0.35);
    out.push(round(pos.x), round(pos.y), round(opacity, 2), pressed ? 1 : 0, grab ? 1 : 0);
  }
  return out;
}

/** For each output frame, the last screenshot taken at or before it. */
function shotIndex(shots: { t: number }[], frames: number): number[] {
  const out: number[] = [];
  let i = 0;
  for (let f = 0; f < frames; f++) {
    while (i + 1 < shots.length && shots[i + 1].t <= f / FPS) i++;
    out.push(i);
  }
  return out;
}

function phrasesOf(captions: Caption[], offset: number, duration: number) {
  const phrases: ChapterPlan['phrases'] = [];
  let words: { w: string; f: number }[] = [];
  let start = 0;
  captions.forEach((c, i) => {
    if (!words.length) start = c.start;
    words.push({ w: c.w, f: Math.round((offset + c.start) * FPS) });
    // Long phrases are split so a caption never runs past about eight words.
    if (c.brk || words.length >= 8 || i === captions.length - 1) {
      const next = captions[i + 1];
      const end = next ? Math.min(next.start, c.end + 0.6) : Math.min(duration, c.end + 0.8);
      phrases.push({ f: Math.round((offset + start) * FPS), to: Math.round((offset + end) * FPS), words });
      words = [];
    }
  });
  return phrases;
}

/**
 * A chapter's recorded timeline, checked against the layout: the camera, the drawing and the thumbnail assume the
 * layout's viewport, so a take recorded for another layout can't be used.
 */
export function readTimeline(cut: Cut, ci: number, out: string, g: Geometry): { tl: Timeline; dir: string } {
  const dir = path.join(out, cut.id, `ch${String(ci + 1).padStart(2, '0')}`);
  const file = path.join(dir, 'timeline.json');
  if (!existsSync(file)) throw new Error(`Chapter ${ci + 1} (${cut.chapters[ci].title}) is not recorded yet; run showpilot record ${cut.id}`);
  const tl = JSON.parse(readFileSync(file, 'utf8')) as Timeline;
  const vp = tl.viewport;
  if (vp && (vp.width !== g.VIEW.w || vp.height !== g.VIEW.h)) {
    throw new Error(`Chapter ${ci + 1} (${cut.chapters[ci].title}) was recorded at ${vp.width}×${vp.height}, not for the ${g.layout} layout (${g.VIEW.w}×${g.VIEW.h}); run showpilot record ${cut.id} again`);
  }
  return { tl, dir };
}

function loadTimeline(cut: Cut, ci: number, out: string, g: Geometry) {
  const { tl, dir } = readTimeline(cut, ci, out, g);
  return { tl, frames: path.relative(out, path.join(dir, 'frames')).replaceAll('\\', '/') };
}

function sceneChapter(cut: Cut, ci: number, voice: Voice, out: string, g: Geometry): ChapterPlan {
  const chapter = cut.chapters[ci];
  const audio: ChapterPlan['audio'] = [];
  const phrases: ChapterPlan['phrases'] = [];
  const words: { w: string; f: number }[] = [];
  const lines: ChapterPlan['lines'] = [];
  const timing = sceneTiming(cut);
  let t = timing.lead;
  chapter.beats.forEach((b, bi) => {
    // In a cut with a tempo, a beat with no words just holds for its musical length.
    const v = voice[beatId(ci, bi)] ?? (cut.tempo && !b.say ? { file: '', duration: tempoSeconds(cut, b) ?? 0, captions: [] } : undefined);
    if (!v) throw new Error(`No narration for ${beatId(ci, bi)}; run showpilot voice ${cut.id}`);
    if (v.file) audio.push({ f: Math.round(t * FPS), src: path.relative(out, v.file).replaceAll('\\', '/'), d: v.duration });
    if (b.say) lines.push({ f: Math.round(t * FPS), text: cleanText(b.say) });
    const length = tempoSeconds(cut, b) ?? v.duration;
    const p = phrasesOf(v.captions, t, t + length + (cut.tempo ? 0 : 1));
    phrases.push(...p);
    words.push(...p.flatMap((x) => x.words));
    t += length + (cut.tempo ? 0 : (b.hold ?? timing.gap));
  });
  const frames = Math.round((t + timing.tail) * FPS);
  const plan: ChapterPlan = { title: chapter.title, kind: 'scene', scene: chapter.scene, props: chapter.props, words, dir: '', files: [], shot: [], frames, cam: [], cursor: [], ripples: [], keys: [], callouts: [], audio, phrases, lines };
  if (!chapter.broll) return plan;
  // B-roll is shown whole (no camera moves); the take runs at least as long as the scene, so it is cut to fit.
  const { tl, frames: dir } = loadTimeline(cut, ci, out, g);
  return {
    ...plan,
    dir,
    files: tl.shots.map((x) => x.file),
    shot: shotIndex(tl.shots, frames),
    cursor: cursorTrack(tl.events, frames),
    ripples: tl.events.filter((e) => e.type === 'down').map((e) => ({ f: Math.round(e.t * FPS), x: e.x!, y: e.y! })),
  };
}

function captureChapter(cut: Cut, ci: number, voice: Voice, out: string, g: Geometry): ChapterPlan {
  const chapter = cut.chapters[ci];
  const { tl, frames: dir } = loadTimeline(cut, ci, out, g);
  const real = Math.ceil(tl.duration * FPS);
  // In a cut with a tempo, a recorded chapter lasts a whole number of musical beats, so the next one starts on the
  // beat: its take plays at whatever speed makes it last its beats (`fit`, or its beats' lengths added up), or, when
  // neither is given, it holds its last frame until the next beat.
  const beatFrames = cut.tempo ? beatSeconds(cut) * FPS : 0;
  const counted = cut.tempo ? chapterBeats(chapter) : undefined;
  const fitted = counted ? Math.round(counted * beatFrames) : 0;
  const speed = fitted ? real / fitted : (chapter.speed ?? 1);
  const frames = fitted || (cut.tempo ? Math.round(Math.ceil(Math.ceil(real / speed) / beatFrames - 1e-9) * beatFrames) : Math.ceil(real / speed));
  // Tracks are worked out at real time, then the frame nearest each output frame's moment is kept.
  const at = (f: number) => Math.min(real - 1, Math.round(f * speed));
  const pick = <T>(list: T[], width: number) => Array.from({ length: frames }, (_, f) => list.slice(at(f) * width, at(f) * width + width)).flat();
  // A sped-up chapter holds the wide shot: zooming on every click at 5× reads as jitter. A take fitted to the music is
  // treated the same once it plays more than half as fast again.
  const track = speed > (fitted ? 1.5 : 1) ? Array.from({ length: real }, () => g.WIDE) : cameraTrack(tl.events, tl.duration, g);
  const cam = pick(track.flatMap((k) => [round(k.s, 4), round(k.x), round(k.y)]), 3);
  const cursor = pick(cursorTrack(tl.events, real), 5);
  const shot = pick(shotIndex(tl.shots, real), 1);
  const F = (t: number) => Math.round((t * FPS) / speed);
  const beats = tl.events.filter((e) => e.type === 'beat');
  const audio: ChapterPlan['audio'] = [];
  const phrases: ChapterPlan['phrases'] = [];
  const said = chapter.voiceover
    ? [{ id: voiceoverId(ci), t: 0.3, say: chapter.voiceover }]
    : beats.map((b) => ({ id: b.id!, t: b.t, say: chapter.beats[Number(b.id!.slice(-3)) - 1]?.say ?? '' }));
  const lines: ChapterPlan['lines'] = [];
  for (const line of said) {
    const v = voice[line.id];
    if (!v) continue;
    lines.push({ f: F(line.t), text: cleanText(line.say) });
    // A fitted take moves each line to where its beat now falls; the line itself plays at its own pace. (A sped-up
    // chapter's voiceover starts at its own time, over the speed-run.)
    const start = fitted ? line.t / speed : line.t;
    if (v.file) audio.push({ f: Math.round(start * FPS), src: path.relative(out, v.file).replaceAll('\\', '/'), d: v.duration });
    phrases.push(...phrasesOf(v.captions, start, frames / FPS));
  }
  const callouts = tl.events
    .filter((e) => e.type === 'callout')
    .map((e) => {
      const nextBeat = beats.find((b) => b.t > e.t);
      return { f: F(e.t), to: F(nextBeat ? nextBeat.t : tl.duration), box: e.box!, text: e.text! };
    });
  return {
    title: tl.title,
    kind: 'capture',
    window: chapter.kind === 'web' && chapter.url ? new URL(chapter.url).host : undefined,
    speed: chapter.speed,
    dir,
    files: tl.shots.map((x) => x.file),
    shot,
    frames,
    cam,
    cursor,
    ripples: tl.events.filter((e) => e.type === 'down').map((e) => ({ f: F(e.t), x: e.x!, y: e.y! })),
    keys: tl.events.filter((e) => e.type === 'keys').map((e) => ({ f: F(e.t), keys: e.keys! })),
    callouts,
    audio,
    phrases,
    lines,
  };
}

/** A silent cut's stand-in for the voice stage: each line lasts its reading time, with estimated word timings. */
function silentVoice(cut: Cut): Voice {
  const voice: Voice = {};
  const add = (id: string, say: string, seconds?: number) => {
    const duration = seconds ?? readSeconds(say);
    voice[id] = { file: '', duration, captions: seconds && cut.tempo ? beatCaptions(say, duration, beatSeconds(cut)) : estimateCaptions(say, duration) };
  };
  cut.chapters.forEach((c, ci) => {
    if (c.voiceover) add(voiceoverId(ci), c.voiceover);
    c.beats.forEach((b, bi) => b.say && add(beatId(ci, bi), b.say, tempoSeconds(cut, b)));
  });
  return voice;
}

/**
 * Where the sound effects go in a chapter: a whoosh (or an impact, for a flash) as it comes in, an impact on each
 * punched phrase and a tick on its other words, a click on every click and keystroke shown, and a cue on each card,
 * format and finished terminal command.
 */
export function chapterSfx(c: ChapterPlan, first: boolean): NonNullable<ChapterPlan['sfx']> {
  const sfx: NonNullable<ChapterPlan['sfx']> = [];
  if (!first && c.transition && c.transition !== 'cut') sfx.push({ f: 0, kind: c.transition === 'flash' ? 'impact' : 'whoosh', gain: 0.8 });
  if (c.scene === 'punch')
    for (const p of c.phrases) p.words.forEach((w, i) => sfx.push({ f: w.f, kind: i === 0 ? 'impact' : 'tick', gain: i === 0 ? 0.75 : 0.45 }));
  if (c.scene === 'cards') spread(c.props?.cards?.length ?? 0, c.frames).forEach((f) => sfx.push({ f, kind: 'whoosh', gain: 0.45 }));
  if (c.scene === 'formats') spread(c.props?.formats?.length ?? 0, c.frames, 0.08, 0.45).forEach((f) => sfx.push({ f, kind: 'pop', gain: 0.6 }));
  if (c.scene === 'terminal')
    for (const l of terminalTimeline(c.props?.lines ?? [], c.frames)) {
      if (l.kind === 'command' || l.kind === 'prompt') sfx.push({ f: l.end, kind: 'click', gain: 0.35 });
      if (l.kind === 'done') sfx.push({ f: l.start, kind: 'tick', gain: 0.35 });
    }
  if (c.scene === 'cta') sfx.push({ f: 0, kind: 'impact', gain: 0.8 });
  if (c.kind === 'capture') {
    for (const r of c.ripples) sfx.push({ f: r.f, kind: 'click', gain: 0.45 });
    for (const k of c.keys) sfx.push({ f: k.f, kind: 'tick', gain: 0.35 });
  }
  return sfx.filter((s) => s.f >= 0 && s.f < c.frames).sort((a, b) => a.f - b.f);
}

/**
 * The launch style's defaults, for whatever a chapter doesn't set itself: a transition into every chapter after the
 * first (whip and zoom in turn), and recorded chapters as tilted 3D shots with their title as a headline (unless the
 * cut shows numbered chapter titles). Sound effects are on unless the cut says `sfx: false`.
 */
export function launchDefaults(cut: Cut): Cut {
  return {
    ...cut,
    sfx: cut.sfx ?? true,
    chapters: cut.chapters.map((c, i) => {
      const recorded = c.kind !== 'scene';
      return {
        ...c,
        transition: c.transition ?? (i === 0 ? undefined : i % 2 ? 'whip' : 'zoom'),
        tilt: c.tilt ?? (recorded ? 8 : undefined),
        headline: c.headline ?? (recorded && !cut.chapterTitles ? c.title : undefined),
      };
    }),
  };
}

export function planCut(original: Cut, brand: Brand, layout: Layout = 'landscape', style: 'launch' | 'classic' = 'classic'): RenderPlan {
  const cut = style === 'launch' ? launchDefaults(original) : original;
  const g = geometryFor(layout);
  const out = OUT;
  const voiceFile = path.join(out, cut.id, 'voice', 'voice.json');
  const voice: Voice = cut.silent ? silentVoice(cut) : existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : {};
  const chapters = cut.chapters.map((c, ci) => {
    const plan = c.kind === 'scene' ? sceneChapter(cut, ci, voice, out, g) : captureChapter(cut, ci, voice, out, g);
    return { ...plan, transition: c.transition, tilt: c.tilt, headline: c.headline };
  });
  if (cut.chapterTitles) chapters.filter((c) => c.kind === 'capture').forEach((c, i) => (c.number = i + 1));
  if (cut.sfx) chapters.forEach((c, i) => (c.sfx = chapterSfx(c, i === 0)));
  return { cut: cut.id, fps: FPS, frames: chapters.reduce((n, c) => n + c.frames, 0), silent: cut.silent, chapterTitles: cut.chapterTitles, layout, brand, chapters, tempo: cut.tempo, style };
}

export function writePlan(cut: Cut, brand: Brand, layout: Layout = 'landscape', music?: RenderPlan['music'], style: 'launch' | 'classic' = 'classic'): string {
  const file = path.join(OUT, cut.id, 'render.json');
  const plan = planCut(cut, brand, layout, style);
  if (plan.chapters.some((c) => c.sfx?.length)) writeSfx(OUT);
  writeFileSync(file, JSON.stringify({ ...plan, music }));
  return file;
}
