// The built-in music for launch-style videos (the default style) when a project sets no `music`: an original,
// melodic electronic track at 120 BPM in A minor, synthesized here so there is nothing to license, arranged to the
// video's length: a build-up, a drop on the first chapter after it, a groove that thins out and builds again every
// half minute or so, and an outro ending with the video. It is made the same way every time (seeded noise) and
// cached in out/_music/.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const THEME_BPM = 120;
const RATE = 44100;
const BEAT = 60 / THEME_BPM;

/** The longest track made in one piece (4 minutes); longer videos loop a loop-friendly 2-minute track instead. */
export const MAX_BEATS = 480;
const LOOP_BEATS = 256;

/** Where the theme track for a video of `seconds` goes, made if it isn't there yet. */
export function themeTrack(out: string, seconds: number): string {
  // Whole bars, plus a bar to ring out, so the same length is reused for videos within a couple of seconds.
  const beats = Math.ceil((seconds + 2) / BEAT / 4) * 4;
  // A long video (a deep dive) gets a groove with no build-up or ending, made to loop seamlessly; the mix loops it and
  // fades it in and out. Making the whole length in one piece would take hundreds of megabytes.
  const loop = beats > MAX_BEATS;
  const dir = path.join(out, '_music');
  const file = path.join(dir, loop ? `theme-loop-${LOOP_BEATS}.wav` : `theme-${beats}.wav`);
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, wav(synthesize(loop ? LOOP_BEATS : beats, loop)));
  }
  return file;
}

/** Which part of the arrangement a beat is in, for a track of `total` beats (a `loop` has no intro or outro). */
export function section(b: number, total: number, loop = false): 'intro' | 'groove' | 'light' | 'outro' {
  const intro = loop ? 0 : total >= 48 ? 16 : 8;
  if (b < intro) return 'intro';
  if (!loop && b >= total - 16) return 'outro';
  // Every 64 beats (32 s) the last 16 thin out to a lighter groove, with a riser back into the full one.
  return (b - intro) % 64 >= 48 ? 'light' : 'groove';
}

function synthesize(total: number, loop = false): { L: Float32Array; R: Float32Array } {
  const N = Math.round(total * BEAT * RATE);
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const send = new Float32Array(N);
  let seed = 1;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 31) - 1;
  const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const at = (beat: number) => Math.round(beat * BEAT * RATE);
  const add = (beat: number, s: Float32Array, gain: number, pan = 0, wet = 0) => {
    const start = at(beat);
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < s.length && start + i < N; i++) {
      if (start + i < 0) continue;
      L[start + i] += s[i] * gl;
      R[start + i] += s[i] * gr;
      send[start + i] += s[i] * gain * wet;
    }
  };
  const svf = () => {
    let low = 0;
    let band = 0;
    return (x: number, cutoff: number, q = 0.8) => {
      const f = 2 * Math.sin((Math.PI * Math.min(cutoff, RATE / 6)) / RATE);
      low += f * band;
      const high = x - low - band / q;
      band += f * high;
      return { low, band, high };
    };
  };
  const buf = (seconds: number, fn: (t: number) => number) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => fn(i / RATE));
  const saw = (ph: number) => 2 * (ph - Math.floor(ph + 0.5));

  const kick = () => {
    let ph = 0;
    return buf(0.5, (t) => {
      ph += (40 + 120 * Math.exp(-t * 28)) / RATE;
      return Math.tanh(2.2 * Math.sin(2 * Math.PI * ph) * Math.exp(-t * 6.5)) + (t < 0.004 ? rnd() * 0.5 : 0);
    });
  };
  const clap = () => {
    const f = svf();
    return buf(0.35, (t) => f(rnd(), 1300, 1.2).band * [0, 0.011, 0.022].reduce((a, o) => a + (t >= o ? Math.exp(-(t - o) * (o === 0.022 ? 16 : 90)) : 0), 0));
  };
  const hat = (open: boolean) => {
    const f = svf();
    return buf(open ? 0.3 : 0.05, (t) => f(rnd(), 9000).high * Math.exp(-t * (open ? 12 : 90)));
  };
  const crash = () => {
    const f = svf();
    return buf(2.2, (t) => f(rnd(), 6000).high * Math.exp(-t * 1.9));
  };
  const riser = (beats: number) => {
    const f = svf();
    const d = beats * BEAT;
    let ph = 0;
    return buf(d, (t) => {
      const p = t / d;
      ph += (200 + 1400 * p * p) / RATE;
      return (f(rnd(), 300 + 7000 * p * p, 1.5).band * 0.9 + 0.25 * Math.sin(2 * Math.PI * ph)) * p ** 1.6;
    });
  };
  const CHORDS = [
    { root: 33, notes: [57, 60, 64] },
    { root: 29, notes: [57, 60, 65] },
    { root: 36, notes: [55, 60, 64] },
    { root: 31, notes: [55, 59, 62] },
  ];
  const pad = (notes: number[], beats: number, cutoff: number) => {
    const d = beats * BEAT;
    const voices = notes.flatMap((m) => [-0.09, 0, 0.11].map((det) => ({ f: midi(m + det), ph: (rnd() + 1) / 2 })));
    const fl = svf();
    return buf(d + 0.4, (t) => {
      let x = 0;
      for (const v of voices) {
        v.ph += v.f / RATE;
        x += saw(v.ph);
      }
      const env = Math.min(1, t / 0.25) * (t > d ? Math.exp(-(t - d) * 8) : 1);
      return (fl(x / voices.length, cutoff, 0.7).low * env) / 1.2;
    });
  };
  const bass = (m: number, beats: number) => {
    const d = beats * BEAT;
    const fl = svf();
    let ph = 0;
    return buf(d, (t) => {
      ph += midi(m) / RATE;
      return fl(saw(ph) * 0.6 + Math.sin(2 * Math.PI * ph) * 0.7, 180 + 1400 * Math.exp(-t * 14), 0.9).low * Math.min(1, t / 0.003) * Math.min(1, (d - t) / 0.01);
    });
  };
  const pluck = (m: number, len: number, bright: number) => {
    const fl = svf();
    let ph = 0;
    return buf(len, (t) => {
      ph += midi(m) / RATE;
      return fl((ph % 1 < 0.5 ? 1 : -1) * 0.6 + saw(ph * 1.003) * 0.4, 600 + bright * Math.exp(-t * 12), 0.9).low * Math.exp(-t * 5) * Math.min(1, t / 0.002);
    });
  };

  const intro = section(0, total, loop) === 'intro' ? (total >= 48 ? 16 : 8) : 0;
  const end = loop ? total : total - 16;
  for (let b = 0; b < total; b++) {
    const s = section(b, total, loop);
    const c = CHORDS[Math.floor(b / 4) % 4];
    const full = s === 'groove' || (s === 'outro' && b < total - 8);
    const light = s === 'light';
    if (full || light) add(b, kick(), light ? 0.5 : 0.62);
    if (full && b % 2 === 1) add(b, clap(), 0.4, 0.1, 0.35);
    if (full || light || (s === 'intro' && b >= intro / 2)) add(b + 0.5, hat(false), full ? 0.2 : 0.12, 0.3);
    if (full) add(b + 0.5, hat(true), 0.08, -0.3);
    if (full || light) for (const e of [0.12, 0.5]) add(b + e, bass(c.root + (e === 0.5 && b % 4 === 3 ? 12 : 0), e === 0.12 ? 0.36 : 0.45), light ? 0.34 : 0.42);
    if (b % 4 === 0) {
      const open = s === 'intro' ? 500 + (b / intro) * 1500 : s === 'outro' ? 1600 - ((b - (total - 16)) / 16) * 1000 : light ? 1700 : 2400;
      add(b, pad(c.notes, 4, open), full ? 0.2 : 0.42, 0, 0.5);
    }
    const notes = [...c.notes, c.notes[0] + 12];
    const level = s === 'intro' ? 0.08 + (b / intro) * 0.06 : s === 'outro' ? 0.12 * Math.max(0, 1 - (b - (total - 16)) / 14) : light ? 0.11 : 0.09;
    for (let k = 0; k < 4; k++) add(b + k / 4, pluck(notes[(b * 4 + k) % notes.length] + 12, 0.2, s === 'intro' ? 1200 + (b / intro) * 1400 : 2600), level, k % 2 ? 0.45 : -0.45, 0.4);
  }
  // A riser into the drop after the intro and back out of every lighter stretch, a crash where each lands.
  const PHRASE = [[0, 76, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 71, 1], [3, 72, 1], [4, 69, 1.5], [5.5, 67, 0.5], [6, 69, 2]];
  if (intro) add(intro - 4, riser(4), 0.32, 0, 0.3);
  for (let b = intro; b < end; b++) {
    if (section(b, total, loop) === 'groove' && (b === intro || section(b - 1, total, loop) === 'light')) {
      if (b > intro) add(b - 4, riser(4), 0.34, 0, 0.3);
      add(b, crash(), 0.16, 0.2, 0.4);
      // A lead melody for the first 16 beats of every full stretch.
      for (const start of [b, b + 8]) for (const [o, m, len] of PHRASE) if (start + o < end) add(start + o, pluck(m, len * BEAT + 0.15, 3200), 0.15, 0.05, 0.55);
    }
  }

  // A small Schroeder reverb on the send, added straight into each channel (no second copy of the track), then a gentle
  // saturation and a fade at both ends (none on a loop, so it joins up).
  const reverb = (side: number) => {
    const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: d + side * 23, b: new Float32Array(d + side * 23), i: 0 }));
    const aps = [225, 556].map((d) => ({ d, b: new Float32Array(d), i: 0 }));
    return (x: number) => {
      let y = 0;
      for (const c of combs) {
        const v = c.b[c.i];
        c.b[c.i] = x + v * 0.8;
        c.i = (c.i + 1) % c.d;
        y += v;
      }
      for (const a of aps) {
        const v = a.b[a.i];
        a.b[a.i] = y + v * 0.5;
        a.i = (a.i + 1) % a.d;
        y = v - y * 0.5;
      }
      return y * 0.25;
    };
  };
  const wl = reverb(0);
  const wr = reverb(1);
  for (let n = 0; n < N; n++) {
    const fade = loop ? 1 : Math.min(1, n / (0.05 * RATE)) * Math.min(1, (N - n) / (1.5 * RATE));
    L[n] = Math.tanh((L[n] + wl(send[n]) * 0.5) * 0.85) * fade;
    R[n] = Math.tanh((R[n] + wr(send[n]) * 0.5) * 0.85) * fade;
  }
  return { L, R };
}

/** 16-bit stereo WAV, peak-normalised to -1 dBFS. */
function wav({ L, R }: { L: Float32Array; R: Float32Array }): Buffer {
  let peak = 0;
  for (let n = 0; n < L.length; n++) peak = Math.max(peak, Math.abs(L[n]), Math.abs(R[n]));
  const k = 10 ** (-1 / 20) / (peak || 1);
  const data = Buffer.alloc(L.length * 4);
  for (let n = 0; n < L.length; n++) {
    data.writeInt16LE(Math.round(L[n] * k * 32767), n * 4);
    data.writeInt16LE(Math.round(R[n] * k * 32767), n * 4 + 2);
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 4, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}
