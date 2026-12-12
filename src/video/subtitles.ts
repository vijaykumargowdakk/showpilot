// Text for silent cuts and subtitle files. A silent cut has no narration, so word timings are estimated from the
// text: each word gets time by its length, and the delivery marks (| breath, || beat, [pause N]) become breaks.
// The result has the same shape as the voice stage's captions, so scenes and subtitles work the same either way.

export type Caption = { w: string; start: number; end: number; brk: boolean };

/** A line as it reads on screen: delivery markup removed, emphasis kept as plain words. */
export function cleanText(say: string): string {
  return say
    .replace(/<\/?\w+>/g, '')
    .replace(/\[pause [\d.]+\]/g, ' ')
    .replace(/\|+/g, ' ')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Word timings for a line shown for `duration` seconds, with a break after every `|`, `||`, pause or sentence end. */
export function estimateCaptions(say: string, duration: number): Caption[] {
  const tokens = say
    .replace(/<\/?\w+>/g, '')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[pause ([\d.]+)\]/g, ' [pause:$1] ')
    .replace(/\|\|/g, ' [pause:0.55] ')
    .replace(/\|/g, ' [pause:0.2] ')
    .split(/\s+/)
    .filter(Boolean);
  const items: ({ w: string; weight: number } | { pause: number })[] = tokens.map((t) => {
    const m = /^\[pause:([\d.]+)\]$/.exec(t);
    return m ? { pause: Number(m[1]) } : { w: t, weight: 0.25 + 0.055 * t.length };
  });
  const total = items.reduce((n, x) => n + ('pause' in x ? x.pause : x.weight), 0) || 1;
  const k = duration / total;
  const out: Caption[] = [];
  let t = 0;
  for (const x of items) {
    if ('pause' in x) {
      if (out.length) out[out.length - 1].brk = true;
      t += x.pause * k;
      continue;
    }
    out.push({ w: x.w, start: round(t), end: round(t + x.weight * k), brk: /[.!?:;]$/.test(x.w) });
    t += x.weight * k;
  }
  if (out.length) out[out.length - 1].brk = true;
  return out;
}

/**
 * A line's words and pauses for a cut timed to music: `|` is a pause of half a beat, `||` and `[pause N]` a whole beat,
 * and the other delivery marks are dropped.
 */
function beatTokens(say: string): string[] {
  return say
    .replace(/<\/?\w+>/g, '')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[pause [\d.]+\]/g, ' || ')
    .replace(/\|\|/g, ' || ')
    .replace(/(?<!\|)\|(?!\|)/g, ' | ')
    .split(/\s+/)
    .filter(Boolean);
}

/** A pause's length in half beats (0 for a word). */
const pauseHalves = (t: string) => (t === '|' ? 1 : t === '||' ? 2 : 0);

/**
 * How many musical beats a line needs in a cut timed to music, so its last word stays up for at least a beat: its
 * words half a beat apart, its pauses, then a beat.
 */
export function beatsNeeded(say: string): number {
  const tokens = beatTokens(say);
  const words = tokens.filter((t) => !pauseHalves(t)).length;
  if (!words) return 0;
  return (words - 1 + tokens.reduce((n, t) => n + pauseHalves(t), 0)) / 2 + 1;
}

/**
 * Word timings for a line in a cut timed to music: the words land on the half-beat grid, a beat apart when there is
 * room, half a beat when the line is long, and pauses add their length (`|` half a beat, `||` a beat). The line is
 * one phrase.
 */
export function beatCaptions(say: string, duration: number, beat: number): Caption[] {
  const half = beat / 2;
  const tokens = beatTokens(say);
  const words = tokens.filter((t) => !pauseHalves(t)).length;
  const pauses = tokens.reduce((n, t) => n + pauseHalves(t), 0) * half;
  // A step of a beat when the last word still lands a beat before the line ends, else half a beat.
  const step = (words - 1) * beat + pauses <= duration - beat ? beat : half;
  const out: Caption[] = [];
  let t = 0;
  for (const tok of tokens) {
    if (pauseHalves(tok)) {
      t += pauseHalves(tok) * half;
      continue;
    }
    if (out.length) t += step;
    out.push({ w: tok, start: round(Math.min(t, duration)), end: round(duration), brk: false });
  }
  for (let i = 0; i < out.length - 1; i++) out[i].end = out[i + 1].start;
  if (out.length) out[out.length - 1].brk = true;
  return out;
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** SubRip time stamp, e.g. 00:01:02,345. */
export function srtTime(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
}

/** Breaks a cue into at most two lines of about `width` characters, at the space nearest the middle. */
export function wrapCue(text: string, width = 42): string {
  if (text.length <= width) return text;
  const mid = text.length / 2;
  let best = -1;
  for (let i = text.indexOf(' '); i !== -1; i = text.indexOf(' ', i + 1)) if (best === -1 || Math.abs(i - mid) < Math.abs(best - mid)) best = i;
  return best === -1 ? text : `${text.slice(0, best)}\n${text.slice(best + 1)}`;
}

export type Cue = { start: number; end: number; text: string };

/** A SubRip file: cues in order, never overlapping, each shown for at least `min` seconds where there is room. */
export function toSrt(cues: Cue[], min = 1.2): string {
  const sorted = [...cues].sort((a, b) => a.start - b.start);
  return sorted
    .map((c, i) => {
      const next = sorted[i + 1]?.start ?? Infinity;
      const end = Math.min(Math.max(c.end, c.start + min), next);
      return `${i + 1}\n${srtTime(c.start)} --> ${srtTime(end)}\n${wrapCue(c.text)}\n`;
    })
    .join('\n');
}
