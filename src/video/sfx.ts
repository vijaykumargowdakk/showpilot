// Sound effects for cuts with `sfx: true`, synthesized here rather than shipped as recordings: a whoosh for
// transitions, an impact for punched words, a click, a tick and a pop. Each is a short mono 48 kHz WAV, made the same
// way every time (seeded noise), written to out/_sfx/ for the renderer to play.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { SfxKind } from './plan';

const RATE = 48000;

/** Seeded white noise, so every render sounds the same. */
function noise(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 31 - 1;
  };
}

/** A state-variable filter: lowpass, bandpass or highpass, with a cutoff that can change on every sample. */
function svf() {
  let low = 0;
  let band = 0;
  return (x: number, cutoff: number, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, RATE / 6)) / RATE);
    low += f * band;
    const high = x - low - band / q;
    band += f * high;
    return { low, band, high };
  };
}

const make = (seconds: number, fn: (t: number, i: number) => number) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => fn(i / RATE, i));

/** Each effect, normalised to -3 dBFS. */
export const SFX: Record<SfxKind, () => Float32Array> = {
  // Air rushing past: band-passed noise sweeping up, swelling and falling away.
  whoosh: () => {
    const n = noise(7);
    const f = svf();
    const d = 0.6;
    return make(d, (t) => {
      const p = t / d;
      const env = Math.sin(Math.PI * Math.min(1, p / 0.62) ** 1.4) ** 2 * (p < 0.62 ? 1 : 1 - (p - 0.62) / 0.38);
      return f(n(), 350 * 10 ** (1.05 * p), 1.4).band * env;
    });
  },
  // A low boom that drops in pitch, with a short burst of noise on top for the hit.
  impact: () => {
    const n = noise(11);
    const f = svf();
    let phase = 0;
    return make(1.1, (t) => {
      phase += (2 * Math.PI * (38 + 72 * Math.exp(-t * 9))) / RATE;
      const boom = Math.sin(phase) * Math.exp(-t * 3.2);
      const hit = f(n(), 2200).low * Math.exp(-t * 38);
      return Math.tanh(1.6 * (boom + 0.9 * hit));
    });
  },
  // A mouse click: a very short, bright noise burst with a little body.
  click: () => {
    const n = noise(3);
    const f = svf();
    return make(0.05, (t) => f(n(), 3500).high * Math.exp(-t * 160) + 0.35 * Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 220));
  },
  // A soft high tick, for words and keystrokes.
  tick: () => make(0.04, (t) => Math.sin(2 * Math.PI * 3900 * t) * Math.exp(-t * 150)),
  // A rounded pop that falls in pitch, for things appearing.
  pop: () => {
    let phase = 0;
    return make(0.14, (t) => {
      phase += (2 * Math.PI * (300 + 520 * Math.exp(-t * 40))) / RATE;
      return Math.sin(phase) * Math.exp(-t * 32);
    });
  },
};

/** 16-bit PCM WAV bytes for mono samples, peak-normalised to -3 dBFS. */
export function wav(samples: Float32Array): Buffer {
  const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const k = 10 ** (-3 / 20) / peak;
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * k)) * 32767), i * 2));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); // PCM
  head.writeUInt16LE(1, 22); // mono
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** Writes out/_sfx/<kind>.wav for each effect that isn't there yet; returns the folder. */
export function writeSfx(out: string): string {
  const dir = path.join(out, '_sfx');
  mkdirSync(dir, { recursive: true });
  for (const [kind, fn] of Object.entries(SFX)) {
    const file = path.join(dir, `${kind}.wav`);
    if (!existsSync(file)) writeFileSync(file, wav(fn()));
  }
  return dir;
}
