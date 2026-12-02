import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cutProblems } from '../config';
import { OUT } from '../paths.mjs';
import { beat, chapter, cut, scene, type Chapter, type Cut } from '../recorder/script';
import { codeChars, spread, terminalTimeline } from './motion';
import { chapterSfx, launchDefaults, planCut } from './plan';
import { MAX_BEATS, section } from './theme';

describe('terminal timeline', () => {
  it('types commands and prompts, then shows results a moment apart', () => {
    const t = terminalTimeline(['> Make a video.', 'Reading…', '✓ Done', '$ npx showpilot'], 600);
    expect(t.map((l) => l.kind)).toEqual(['prompt', 'output', 'done', 'command']);
    expect(t.map((l) => l.text)).toEqual(['Make a video.', 'Reading…', 'Done', 'npx showpilot']);
    expect(t[0].end).toBeGreaterThan(t[0].start);
    expect(t[1].start).toBe(t[1].end);
    for (let i = 1; i < t.length; i++) expect(t[i].start).toBeGreaterThanOrEqual(t[i - 1].end);
  });

  it('speeds a long session up to fit the scene', () => {
    const t = terminalTimeline(['$ ' + 'x'.repeat(400)], 120);
    expect(t[0].end).toBeLessThanOrEqual(120 * 0.9);
  });
});

describe('spread and code', () => {
  it('spreads items evenly inside the scene', () => {
    expect(spread(3, 100, 0.1, 0.3)).toEqual([10, 40, 70]);
    expect(spread(1, 100)).toEqual([6]);
  });

  it('types the whole file by about 70% of the scene, never backwards', () => {
    let last = 0;
    for (let f = 0; f <= 100; f++) {
      const n = codeChars(500, f, 100);
      expect(n).toBeGreaterThanOrEqual(last);
      last = n;
    }
    expect(codeChars(500, 0, 100)).toBe(0);
    expect(codeChars(500, 71, 100)).toBe(500);
  });
});

describe('cuts timed to music', () => {
  const brand = { name: 'Taskly' };
  const tempo = cut({
    id: 'beat',
    title: 'Beat',
    silent: true,
    tempo: { bpm: 120 },
    sfx: true,
    chapters: [
      scene('Open', 'terminal', [beat({ beats: 8 })], { props: { lines: ['$ npx showpilot'] } }),
      { ...scene('Hit', 'punch', [beat({ say: 'This video made itself.', beats: 4 }), beat({ say: 'No timeline.', beats: 3 })]), transition: 'flash' },
    ],
  });

  it('makes every scene exactly its beats long, so chapters start on the grid', () => {
    const plan = planCut(tempo, brand);
    expect(plan.chapters.map((c) => c.frames)).toEqual([8 * 30, 7 * 30]);
    expect(plan.tempo).toEqual({ bpm: 120 });
    // Each beat's line is one phrase, its words on the beat grid.
    const [a, b] = plan.chapters[1].phrases;
    expect(a.words.map((w) => w.f)).toEqual([0, 30, 60, 90]);
    expect(b.f).toBe(120);
  });

  it('places sound effects: a flash hits, punched words thump and tick, typed commands click', () => {
    const plan = planCut(tempo, brand);
    expect(plan.chapters[0].sfx?.map((s) => s.kind)).toEqual(['click']);
    const punch = plan.chapters[1].sfx!;
    expect(punch[0]).toMatchObject({ f: 0, kind: 'impact' });
    expect(punch.filter((s) => s.kind === 'impact')).toHaveLength(3);
    expect(punch.filter((s) => s.kind === 'tick')).toHaveLength(4);
  });

  it('plays no transition sound on the first chapter, and none without sfx', () => {
    const plan = planCut({ ...tempo, sfx: false }, brand);
    expect(plan.chapters.every((c) => !c.sfx)).toBe(true);
    const first = { ...planCut(tempo, brand).chapters[1], transition: 'whip' as const };
    expect(chapterSfx(first, true).some((s) => s.f === 0 && s.kind === 'whoosh')).toBe(false);
    expect(chapterSfx(first, false)[0]).toMatchObject({ f: 0, kind: 'whoosh' });
  });
});

describe('recorded chapters in a cut timed to music', () => {
  const brand = { name: 'Taskly' };
  const id = `grid-test-${process.pid}`;
  const dir = path.join(OUT, id, 'ch01');
  const take = (beats: Parameters<typeof chapter>[1], extra: Partial<Chapter> = {}): Cut => ({ id, title: 'Grid', silent: true, tempo: { bpm: 120 }, chapters: [{ ...chapter('App', beats), ...extra }] });
  beforeAll(() => {
    mkdirSync(dir, { recursive: true });
    // A take of 2.13 s: 128 frames, not a whole number of beats (30 frames at 120 BPM).
    writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({ title: 'App', duration: 2.13, viewport: { width: 1920, height: 1080 }, shots: [{ t: 0, file: 'a.jpg' }], events: [] }));
  });
  afterAll(() => rmSync(path.join(OUT, id), { recursive: true, force: true }));

  it('lasts its fit, or its beats added up, or is rounded up to whole beats', () => {
    expect(planCut(take([beat({})], { fit: 4 }), brand).chapters[0].frames).toBe(120);
    expect(planCut(take([beat({ beats: 2 }), beat({ beats: 3 })]), brand).chapters[0].frames).toBe(150);
    expect(planCut(take([beat({ beats: 2 }), beat({})]), brand).chapters[0].frames).toBe(150);
  });
});

describe('cut values', () => {
  const base = cut({ id: 'x', title: 'X', chapters: [scene('A', 'punch', [beat({ say: 'Hi', beats: 2 })])] });
  it('accepts a sensible tempo and lengths', () => {
    expect(cutProblems({ ...base, tempo: { bpm: 120 } })).toEqual([]);
  });
  it('refuses a tempo, beats or fit that is not a number above 0', () => {
    expect(cutProblems({ ...base, tempo: { bpm: 0 } })[0]).toMatch(/^tempo.bpm/);
    expect(cutProblems({ ...base, chapters: [scene('A', 'punch', [beat({ say: 'Hi', beats: -1 })])] })[0]).toMatch(/beat 1: beats/);
    expect(cutProblems({ ...base, chapters: [{ ...chapter('A', []), fit: Number.NaN }] })[0]).toMatch(/fit is a number/);
  });
});

describe('the launch style (the default)', () => {
  const brand = { name: 'Taskly' };
  const c = cut({
    id: 'style',
    title: 'Style',
    silent: true,
    chapters: [
      scene('One', 'kinetic', [beat({ say: 'Hello there.' })]),
      scene('Two', 'punch', [beat({ say: 'Fast.' })]),
      { ...scene('Three', 'cta', [beat({ say: 'Bye.' })]), transition: 'cut' },
      scene('Four', 'badges', [beat({ say: 'Yes.' })], { props: { badges: [{ word: 'yes', title: 'Yes' }] } }),
    ],
  });

  it('adds transitions after the first chapter, keeping any the cut sets, and turns sound effects on', () => {
    const plan = planCut(c, brand, 'landscape', 'launch');
    expect(plan.style).toBe('launch');
    expect(plan.chapters.map((ch) => ch.transition)).toEqual([undefined, 'whip', 'cut', 'whip']);
    expect(plan.chapters.every((ch) => Array.isArray(ch.sfx))).toBe(true);
    expect(plan.chapters[1].sfx?.[0]).toMatchObject({ f: 0, kind: 'whoosh' });
  });

  it('leaves a cut alone in the classic style, and keeps sfx: false in the launch style', () => {
    const classic = planCut(c, brand, 'landscape', 'classic');
    expect(classic.chapters.map((ch) => ch.transition)).toEqual([undefined, undefined, 'cut', undefined]);
    expect(classic.chapters.every((ch) => !ch.sfx)).toBe(true);
    expect(planCut({ ...c, sfx: false }, brand, 'landscape', 'launch').chapters.every((ch) => !ch.sfx)).toBe(true);
  });

  it('shows recorded chapters tilted, with their title as a headline', () => {
    const d = launchDefaults(cut({ id: 'r', title: 'R', chapters: [chapter('Adding tasks', []), { ...chapter('Filters', []), tilt: 0, headline: 'Find anything' }] }));
    expect(d.chapters.map((ch) => [ch.tilt, ch.headline])).toEqual([[8, 'Adding tasks'], [0, 'Find anything']]);
    expect(launchDefaults({ ...d, chapterTitles: true, chapters: [chapter('Adding tasks', [])] }).chapters[0].headline).toBeUndefined();
  });
});

describe('the built-in music', () => {
  it('builds up, grooves with lighter stretches, and ends with an outro', () => {
    const total = 160;
    expect(section(0, total)).toBe('intro');
    expect(section(16, total)).toBe('groove');
    expect(section(16 + 50, total)).toBe('light');
    expect(section(16 + 64, total)).toBe('groove');
    expect(section(total - 1, total)).toBe('outro');
    expect(section(0, 32)).toBe('intro');
    expect(section(8, 32)).toBe('groove');
  });

  it('makes a long video a loop with no build-up or ending, so it never has to be made whole', () => {
    expect(section(0, 256, true)).toBe('groove');
    expect(section(255, 256, true)).not.toBe('outro');
    expect(MAX_BEATS).toBe(480);
  });
});
