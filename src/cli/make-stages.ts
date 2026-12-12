// Which stages `showpilot make` runs for a cut, in order.
import type { Cut } from '../recorder/script';

export const STAGES = ['check', 'voice', 'record', 'render', 'dub', 'thumbnail'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * A narrated cut is voiced before recording, so its takes are paced to the voice. A silent cut with `speak` lines (a
 * launch-style video with a narrator) is paced by its beats, so it is voiced after rendering and then dubbed, giving
 * both versions; unless `musicOnly`, or there is no voice to narrate with. A cut with a thumbnail ends with it. `from`
 * skips the stages before it, so `--from render` finishes a run whose takes were already recorded and checked.
 */
export function makeStages(cut: Cut, opts: { voice: boolean; musicOnly?: boolean; from?: Stage }): { stages: Stage[]; dubbed: boolean; noVoice: boolean } {
  const spoken = !!cut.silent && !opts.musicOnly && cut.chapters.some((c) => c.beats.some((b) => b.say && typeof b.speak === 'string'));
  const dubbed = spoken && opts.voice;
  const order: Stage[] = cut.silent ? ['check', 'record', 'render', 'voice', 'dub', 'thumbnail'] : ['check', 'voice', 'record', 'render', 'thumbnail'];
  const stages = order.filter((s) => (s !== 'voice' || !cut.silent || dubbed) && (s !== 'dub' || dubbed) && (s !== 'thumbnail' || !!cut.thumbnail));
  const from = opts.from ?? 'check';
  // Starting from a stage this cut doesn't have (e.g. `dub` for a music-only cut) starts at the next one it does.
  const start = order.indexOf(from) >= 0 ? order.indexOf(from) : order.length;
  return { stages: stages.filter((s) => order.indexOf(s) >= start), dubbed, noVoice: spoken && !opts.voice };
}
