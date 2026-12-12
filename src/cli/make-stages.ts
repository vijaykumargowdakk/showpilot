// Which stages `showpilot make` runs for a cut, in order.
import type { Cut } from '../recorder/script';

export const STAGES = ['check', 'voice', 'record', 'render', 'dub', 'thumbnail'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * A narrated cut is voiced before recording (takes are paced to the voice). A silent cut with `speak` lines (a
 * launch-style video with a narrator) is voiced too, and dubbed after rendering, so both versions come out, unless
 * `musicOnly`, or there is no voice to narrate with. A cut with a thumbnail ends with it. `from` skips earlier stages.
 */
export function makeStages(cut: Cut, opts: { voice: boolean; musicOnly?: boolean; from?: Stage }): { stages: Stage[]; dubbed: boolean; noVoice: boolean } {
  const spoken = !!cut.silent && !opts.musicOnly && cut.chapters.some((c) => c.beats.some((b) => typeof b.speak === 'string'));
  const dubbed = spoken && opts.voice;
  const from = STAGES.indexOf(opts.from ?? 'check');
  const stages = STAGES.filter((s) => (s !== 'voice' || !cut.silent || dubbed) && (s !== 'dub' || dubbed) && (s !== 'thumbnail' || !!cut.thumbnail)).filter((s) => STAGES.indexOf(s) >= from);
  return { stages, dubbed, noVoice: spoken && !opts.voice };
}
