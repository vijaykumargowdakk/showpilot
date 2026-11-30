import { describe, expect, it } from 'vitest';
import { type Config, configProblems, videoOf, videoProblems } from './config';

const base: Config = { app: { url: 'http://localhost:5173' }, brand: { name: 'Taskly' } };
const problems = (extra: object) => configProblems({ ...base, ...extra } as Config);

describe('configProblems', () => {
  it('accepts a config with every value it checks', () => {
    expect(configProblems(base)).toEqual([]);
    expect(problems({ layout: 'vertical-desktop', size: '4k', music: { file: 'a.mp3', volume: -3 }, app: { url: 'x', colorScheme: 'dark' } })).toEqual([]);
    expect(problems({ layout: 'vertical-phone', size: '1080p', music: 'a.mp3' })).toEqual([]);
  });

  it('names a layout or size outside the list, with the values it may be', () => {
    expect(problems({ layout: 'vertical' })).toEqual(["layout: 'vertical' isn't a layout; use 'landscape', 'vertical-phone' or 'vertical-desktop'"]);
    expect(problems({ size: '4K' })).toEqual(["size: '4K' isn't a size; use '1080p' or '4k'"]);
    expect(problems({ app: { url: 'x', colorScheme: 'night' } })).toEqual(["app.colorScheme: 'night' isn't a colour scheme; use 'light' or 'dark'"]);
  });

  it('explains a music entry it cannot use', () => {
    expect(problems({ music: { volume: -3 } })[0]).toMatch(/^music: give a file/);
    expect(problems({ music: 3 })[0]).toMatch(/^music: give a file/);
    expect(problems({ music: { file: 'a.mp3', volume: 'quiet' } })).toEqual(["music.volume: 'quiet' isn't a number of dB, e.g. volume: -3"]);
  });

  it("takes a cut's layout and size over the config's", () => {
    expect(videoOf({})).toEqual({ layout: 'landscape', size: '1080p' });
    expect(videoOf({ layout: 'vertical-desktop', size: '4k' })).toEqual({ layout: 'vertical-desktop', size: '4k' });
    expect(videoOf({ layout: 'vertical-desktop', size: '4k' }, { layout: 'landscape' })).toEqual({ layout: 'landscape', size: '4k' });
    expect(videoOf({}, { layout: 'vertical-phone', size: '4k' })).toEqual({ layout: 'vertical-phone', size: '4k' });
    expect(videoProblems({ layout: 'vertical' })).toHaveLength(1);
  });

  it('lists every problem at once', () => {
    expect(problems({ layout: 'tall', size: 720 })).toHaveLength(2);
  });
});
