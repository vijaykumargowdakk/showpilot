// The showcase's soundtrack, synthesized from scratch so it needs no licence: 84 s of melodic electronic music at
// 120 BPM in A minor, arranged to the showcase cut's chapters (beat numbers below). Plain Node, no dependencies.
//   node examples/showcase/music/make-track.mjs     → examples/showcase/assets/showpilot-theme.wav (+ .mp3 with ffmpeg)
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const BPM = 120;
const BEAT = 60 / BPM;
const SECONDS = 84;
const N = Math.round(SECONDS * RATE);
const L = new Float32Array(N);
const R = new Float32Array(N);
const send = new Float32Array(N); // to the reverb

// Sections, in beats (the cut's chapters): what plays where.
// Light sections keep the groove but drop the claps and extra hats, so the narrated version has room for the voice.
const S = { intro: [0, 12], dropA: [12, 24], what: [24, 34], how: [34, 50], code: [50, 62], app: [62, 82], voice: [82, 98], cards: [98, 110], formats: [110, 122], whatfor: [122, 130], brk: [130, 142], dropB: [142, 150], outro: [150, 168] };
const inS = (b, ...names) => names.some((n) => b >= S[n][0] && b < S[n][1]);
const groove = (b) => inS(b, 'dropA', 'what', 'how', 'code', 'app', 'voice', 'cards', 'formats', 'whatfor', 'dropB') || (inS(b, 'outro') && b < 158);
const light = (b) => inS(b, 'what', 'code', 'voice');

let seed = 1;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 31) - 1;
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
const at = (beat) => Math.round(beat * BEAT * RATE);

/** Adds a mono voice at `beat`, panned (-1 left … 1 right), with some of it sent to the reverb. */
function add(beat, samples, gain, pan = 0, wet = 0) {
  const start = at(beat);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < samples.length && start + i < N; i++) {
    if (start + i < 0) continue;
    L[start + i] += samples[i] * gl;
    R[start + i] += samples[i] * gr;
    send[start + i] += samples[i] * gain * wet;
  }
}

function svf() {
  let low = 0;
  let band = 0;
  return (x, cutoff, q = 0.8) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, RATE / 6)) / RATE);
    low += f * band;
    const high = x - low - band / q;
    band += f * high;
    return { low, band, high };
  };
}

const buf = (seconds, fn) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => fn(i / RATE, i));
const saw = (ph) => 2 * (ph - Math.floor(ph + 0.5));

// --- Drums ---
const kick = () => {
  let ph = 0;
  return buf(0.5, (t) => {
    ph += (40 + 120 * Math.exp(-t * 28)) / RATE;
    return Math.tanh(2.2 * Math.sin(2 * Math.PI * ph) * Math.exp(-t * 6.5)) + (t < 0.004 ? rnd() * 0.5 : 0);
  });
};
const clap = () => {
  const f = svf();
  return buf(0.35, (t) => {
    const bursts = [0, 0.011, 0.022].reduce((a, o) => a + (t >= o ? Math.exp(-(t - o) * (o === 0.022 ? 16 : 90)) : 0), 0);
    return f(rnd(), 1300, 1.2).band * bursts;
  });
};
const hat = (open) => {
  const f = svf();
  return buf(open ? 0.3 : 0.05, (t) => f(rnd(), 9000).high * Math.exp(-t * (open ? 12 : 90)));
};
const crash = () => {
  const f = svf();
  return buf(2.2, (t) => f(rnd(), 6000).high * Math.exp(-t * 1.9));
};
const boom = () => {
  let ph = 0;
  const f = svf();
  return buf(2, (t) => {
    ph += (32 + 70 * Math.exp(-t * 5)) / RATE;
    return Math.tanh(1.8 * Math.sin(2 * Math.PI * ph) * Math.exp(-t * 1.6)) + 0.6 * f(rnd(), 1800).low * Math.exp(-t * 14);
  });
};
// Noise sweeping up, with a rising tone, over `beats` beats, ending on the drop.
const riser = (beats) => {
  const f = svf();
  const d = beats * BEAT;
  let ph = 0;
  return buf(d, (t) => {
    const p = t / d;
    ph += (200 + 1400 * p * p) / RATE;
    return (f(rnd(), 300 + 7000 * p * p, 1.5).band * 0.9 + 0.25 * Math.sin(2 * Math.PI * ph)) * p ** 1.6;
  });
};

// --- Tonal ---
const CHORDS = [
  { root: 33, notes: [57, 60, 64] }, // Am
  { root: 29, notes: [57, 60, 65] }, // F
  { root: 36, notes: [55, 60, 64] }, // C
  { root: 31, notes: [55, 59, 62] }, // G
];
const chordAt = (beat) => CHORDS[Math.floor(beat / 4) % 4];

// A warm pad: three detuned saws per note, low-passed (the cutoff opens over `open`).
function pad(notes, beats, cutoff) {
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
}
// A plucked bass note: a saw through a closing filter.
function bass(m, beats) {
  const d = beats * BEAT;
  const fl = svf();
  let ph = 0;
  return buf(d, (t) => {
    ph += midi(m) / RATE;
    const x = saw(ph) * 0.6 + Math.sin(2 * Math.PI * ph) * 0.7;
    return fl(x, 180 + 1400 * Math.exp(-t * 14), 0.9).low * Math.min(1, t / 0.003) * Math.min(1, (d - t) / 0.01);
  });
}
// A short square pluck for the arpeggio and the lead.
function pluck(m, len, bright) {
  const fl = svf();
  let ph = 0;
  return buf(len, (t) => {
    ph += midi(m) / RATE;
    const x = (ph % 1 < 0.5 ? 1 : -1) * 0.6 + saw(ph * 1.003) * 0.4;
    return fl(x, 600 + bright * Math.exp(-t * 12), 0.9).low * Math.exp(-t * 5) * Math.min(1, t / 0.002);
  });
}

// --- Arrangement ---
for (let b = 0; b < 166; b++) {
  const c = chordAt(b);
  // Kick on every beat in the grooves; claps on 2 and 4; hats on the off-beats, open hats in the big sections.
  if (groove(b)) add(b, kick(), 0.62);
  if (groove(b) && b % 2 === 1 && !light(b)) add(b, clap(), 0.4, 0.1, 0.35);
  if (groove(b) || (inS(b, 'intro') && b >= 4) || inS(b, 'brk')) add(b + 0.5, hat(false), inS(b, 'intro', 'brk') ? 0.12 : 0.2, 0.3);
  if (inS(b, 'how', 'app', 'cards', 'formats', 'whatfor', 'dropB')) add(b + 0.5, hat(true), 0.09, -0.3);
  if (groove(b) && inS(b, 'app', 'cards', 'formats', 'whatfor', 'dropB')) add(b + 0.25, hat(false), 0.08, 0.4);
  // Bass: eighth notes on the root, ducked by the kick (each note starts after it).
  if (groove(b)) for (const e of [0.12, 0.5]) add(b + e, bass(c.root + (e === 0.5 && b % 4 === 3 ? 12 : 0), e === 0.12 ? 0.36 : 0.45), 0.42);
  // The pad, once a bar; its filter opens through the intro and the breakdown.
  if (b % 4 === 0) {
    const open = inS(b, 'intro') ? 500 + (b / 12) * 1500 : inS(b, 'brk') ? 900 + ((b - 130) / 12) * 1800 : inS(b, 'outro') ? 1600 - ((b - 150) / 18) * 1000 : light(b) ? 1700 : 2400;
    add(b, pad(c.notes, 4, open), groove(b) ? 0.2 : 0.46, 0, 0.5);
  }
  // Sixteenth-note arpeggio over the chord.
  if (!inS(b, 'dropA') || b >= 16) {
    const notes = [...c.notes, c.notes[0] + 12];
    for (let k = 0; k < 4; k++) {
      const m = notes[(b * 4 + k) % notes.length] + 12;
      const quiet = inS(b, 'intro') ? 0.08 + (b / 12) * 0.06 : inS(b, 'outro') ? 0.12 * Math.max(0, 1 - (b - 150) / 16) : inS(b, 'brk') ? 0.12 : 0.09;
      add(b + k / 4, pluck(m, 0.2, inS(b, 'intro') ? 1200 + b * 120 : 2600), quiet, k % 2 ? 0.45 : -0.45, 0.4);
    }
  }
}
// A lead melody in the cards and formats sections and the second drop: one phrase per two bars.
const PHRASE = [
  [0, 76, 1], [1, 74, 0.5], [1.5, 72, 0.5], [2, 71, 1], [3, 72, 1],
  [4, 69, 1.5], [5.5, 67, 0.5], [6, 69, 2],
];
for (const start of [98, 106, 114, 142]) for (const [o, m, len] of PHRASE) add(start + o, pluck(m, len * BEAT + 0.15, 3200), 0.17, 0.05, 0.55);
// Risers into the drops, crashes and booms on them.
add(8, riser(4), 0.32, 0, 0.3);
add(138, riser(4), 0.36, 0, 0.3);
for (const b of [12, 34, 62, 98, 122, 142]) add(b, crash(), 0.16, 0.2, 0.4);
for (const b of [12, 122, 142, 150]) add(b, boom(), 0.55, 0, 0.2);
// Clap roll into the second drop.
for (let k = 0; k < 8; k++) add(140 + k / 4, clap(), 0.12 + k * 0.03, 0, 0.3);

// --- Reverb (a small Schroeder network on the send) and master ---
function reverb(x, side) {
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ d: d + side * 23, buf: new Float32Array(d + side * 23), i: 0, fb: 0.8 }));
  const aps = [225, 556].map((d) => ({ d, buf: new Float32Array(d), i: 0 }));
  const out = new Float32Array(x.length);
  for (let n = 0; n < x.length; n++) {
    let y = 0;
    for (const c of combs) {
      const v = c.buf[c.i];
      c.buf[c.i] = x[n] + v * c.fb;
      c.i = (c.i + 1) % c.d;
      y += v;
    }
    for (const a of aps) {
      const v = a.buf[a.i];
      a.buf[a.i] = y + v * 0.5;
      a.i = (a.i + 1) % a.d;
      y = v - y * 0.5;
    }
    out[n] = y * 0.25;
  }
  return out;
}
const wl = reverb(send, 0);
const wr = reverb(send, 1);
let peak = 0;
for (let n = 0; n < N; n++) {
  const fade = Math.min(1, n / (0.05 * RATE)) * Math.min(1, (N - n) / (1.5 * RATE));
  L[n] = Math.tanh((L[n] + wl[n] * 0.5) * 0.85) * fade;
  R[n] = Math.tanh((R[n] + wr[n] * 0.5) * 0.85) * fade;
  peak = Math.max(peak, Math.abs(L[n]), Math.abs(R[n]));
}

// 16-bit stereo WAV at -1 dBFS peak.
const k = 10 ** (-1 / 20) / peak;
const data = Buffer.alloc(N * 4);
for (let n = 0; n < N; n++) {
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

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');
mkdirSync(dir, { recursive: true });
const wavFile = path.join(dir, 'showpilot-theme.wav');
writeFileSync(wavFile, Buffer.concat([head, data]));
const mp3 = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wavFile, '-codec:a', 'libmp3lame', '-b:a', '160k', path.join(dir, 'showpilot-theme.mp3')], { stdio: 'inherit' });
console.log(`→ ${wavFile}${mp3.status === 0 ? ' and showpilot-theme.mp3' : ' (ffmpeg not found: no .mp3)'}`);
