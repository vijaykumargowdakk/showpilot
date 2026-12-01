// Timing for the drawn scenes that animate on their own (terminal, code, cards, formats), in frames. Shared by the
// planner, which places sound effects on these moments, and the Remotion scenes, which draw them, so both agree.

/** One line of a terminal session: typed (a command or a prompt) or shown at once (output, a ticked result). */
export type TermLine = { kind: 'command' | 'prompt' | 'done' | 'output'; text: string; start: number; end: number };

const TYPE_CPS = { command: 32, prompt: 26 };

/**
 * When each terminal line starts and finishes, in frames. `$ ` lines are typed commands and `> ` lines typed prompts,
 * each followed by a short pause; `✓ ` lines are results and anything else output, shown a moment apart. A session
 * longer than the scene is sped up to fit in 90% of it.
 */
export function terminalTimeline(lines: string[], frames: number, fps = 60): TermLine[] {
  const out: TermLine[] = [];
  let t = 0.25 * fps;
  for (const raw of lines) {
    const kind: TermLine['kind'] = raw.startsWith('$ ') ? 'command' : raw.startsWith('> ') ? 'prompt' : raw.startsWith('✓ ') ? 'done' : 'output';
    const text = kind === 'output' ? raw : raw.slice(2);
    if (kind === 'command' || kind === 'prompt') {
      const typing = (text.length / TYPE_CPS[kind]) * fps;
      out.push({ kind, text, start: t, end: t + typing });
      t += typing + 0.35 * fps;
    } else {
      out.push({ kind, text, start: t, end: t });
      t += (kind === 'done' ? 0.32 : 0.12) * fps;
    }
  }
  const k = t > frames * 0.9 ? (frames * 0.9) / t : 1;
  return out.map((l) => ({ ...l, start: Math.round(l.start * k), end: Math.round(l.end * k) }));
}

/** When each of `n` items appears, spread evenly between `lead` and `1 - tail` of the scene, in frames. */
export function spread(n: number, frames: number, lead = 0.06, tail = 0.3): number[] {
  const a = frames * lead;
  const b = frames * (1 - tail);
  return Array.from({ length: n }, (_, i) => Math.round(n === 1 ? a : a + ((b - a) * i) / (n - 1)));
}

/** How many characters of a code file are shown at `frame`: typed over the first 70% of the scene. */
export function codeChars(total: number, frame: number, frames: number): number {
  const p = Math.min(1, Math.max(0, (frame - frames * 0.04) / (frames * 0.66)));
  // Ease out, so the typing slows as the file completes.
  return Math.round(total * (1 - (1 - p) ** 1.6));
}
