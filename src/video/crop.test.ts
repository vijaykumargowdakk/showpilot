import { describe, expect, it } from 'vitest';
import { fitCrop } from './crop';

describe('fitCrop', () => {
  const desktop = { width: 1920, height: 1080 };
  const phone = { width: 430, height: 770 };

  it('keeps a crop that is inside the recording', () => {
    expect(fitCrop({ x: 40, y: 100, width: 1300, height: 700 }, desktop)).toEqual({ crop: { x: 40, y: 100, width: 1300, height: 700 }, fitted: false });
  });

  it('uses the whole screen for a crop that reaches past the edge', () => {
    const whole = { crop: { x: 0, y: 0, width: 430, height: 770 }, fitted: true };
    expect(fitCrop({ x: 40, y: 100, width: 1300, height: 700 }, phone)).toEqual(whole);
    expect(fitCrop({ x: -20, y: 0, width: 200, height: 400 }, phone)).toEqual(whole);
    expect(fitCrop({ x: 1200, y: 100, width: 600, height: 600 }, phone)).toEqual(whole);
  });
});
