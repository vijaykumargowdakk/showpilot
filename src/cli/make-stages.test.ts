import { describe, expect, it } from 'vitest';
import { beat, chapter, cut, scene } from '../recorder/script';
import { makeStages } from './make-stages';

const narrated = cut({ id: 'n', title: 'N', chapters: [chapter('A', [beat({ say: 'Hi.' })])] });
const silent = cut({ id: 's', title: 'S', silent: true, chapters: [scene('A', 'punch', [beat({ say: 'Hi.' })])] });
const spoken = cut({ ...silent, id: 'v', chapters: [scene('A', 'punch', [beat({ say: 'Hi.', speak: 'Hello there.' }), beat({ say: 'No.', speak: false })])], thumbnail: { chapter: 1, at: 0, crop: { x: 0, y: 0, width: 10, height: 10 }, headlines: [] } });

describe('make', () => {
  it('voices a narrated cut before recording, and never dubs it', () => {
    expect(makeStages(narrated, { voice: true }).stages).toEqual(['check', 'voice', 'record', 'render']);
  });

  it('records and renders a silent cut without spoken lines', () => {
    expect(makeStages(silent, { voice: true }).stages).toEqual(['check', 'record', 'render']);
  });

  it('voices and dubs a silent cut with speak lines, so both versions come out', () => {
    const m = makeStages(spoken, { voice: true });
    expect(m.stages).toEqual(['check', 'voice', 'record', 'render', 'dub', 'thumbnail']);
    expect(m.dubbed).toBe(true);
  });

  it('skips the narrated version with --music-only, or when there is no voice (and says so)', () => {
    expect(makeStages(spoken, { voice: true, musicOnly: true }).stages).toEqual(['check', 'record', 'render', 'thumbnail']);
    const none = makeStages(spoken, { voice: false });
    expect(none.stages).not.toContain('dub');
    expect(none.noVoice).toBe(true);
  });

  it('starts from a later stage', () => {
    expect(makeStages(spoken, { voice: true, from: 'dub' }).stages).toEqual(['dub', 'thumbnail']);
  });
});
