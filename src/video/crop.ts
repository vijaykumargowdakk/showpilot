// The thumbnail's crop of a recorded screenshot, in the recording's CSS pixels.
import type { Box } from '../recorder/script';

/**
 * The crop if it is inside the recorded viewport, else the whole screen: a crop that reaches past the edge was written
 * for a recording of another size (a desktop crop on a phone take), and trimming it would cut the screen off mid-way.
 */
export function fitCrop(crop: Box, view: { width: number; height: number }): { crop: Box; fitted: boolean } {
  const inside = crop.x >= 0 && crop.y >= 0 && crop.width > 0 && crop.height > 0 && crop.x + crop.width <= view.width && crop.y + crop.height <= view.height;
  return inside ? { crop, fitted: false } : { crop: { x: 0, y: 0, width: view.width, height: view.height }, fitted: true };
}
