// showpilot thumbnail <cut>: renders the cut's thumbnail (cut.thumbnail) as out/<cut>/thumbnail-1.jpg, -2.jpg, …
// one per headline: the headline and chips on the left, the chosen recorded screenshot cropped and tilted on the right.
// A vertical cut gets a 1080×1920 cover instead: the headline on top, the screenshot below.
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import { loadConfig, loadCut, videoOf } from '../config';
import { fitCrop } from '../video/crop';
import { geometryFor } from '../video/geometry';
import { readTimeline } from '../video/plan';
import { OUT } from '../paths.mjs';
import { brandFor } from './brand';
import { chromiumOptions, withBundle } from './bundle';

const config = await loadConfig();
const cut = await loadCut(process.argv[2]);
const spec = cut.thumbnail;
if (!spec) throw new Error(`${cut.id} has no thumbnail: add thumbnail: { chapter, at, crop, headlines } to the cut`);
const { layout } = videoOf(config, cut);
// Refuses a take recorded for another layout (e.g. a desktop take after the cut became vertical), as render does.
const { tl, dir } = readTimeline(cut, spec.chapter - 1, OUT, geometryFor(layout));
const shot = path.relative(OUT, path.join(dir, 'frames', tl.shots.filter((s) => s.t <= spec.at).pop()!.file)).replaceAll('\\', '/');
const brand = brandFor(config);
const view = tl.viewport ?? { width: 1920, height: 1080 };
const { crop, fitted } = fitCrop(spec.crop, view);
if (fitted) console.log(`thumbnail.crop reaches outside the ${view.width}×${view.height} recording, so the thumbnail shows the whole screen`);
const id = layout === 'landscape' ? 'Thumbnail' : 'ThumbnailTall';

await withBundle(`${cut.id}-thumbnail`, async (serveUrl) => {
  for (const [i, headline] of spec.headlines.entries()) {
    const inputProps = { brand, shot, viewWidth: view.width, crop, lines: headline.lines, accentFrom: headline.accentFrom ?? headline.lines.length, chips: spec.chips ?? [], phone: layout === 'vertical-phone' };
    const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
    const output = path.join(OUT, cut.id, `thumbnail-${i + 1}.jpg`);
    await renderStill({ serveUrl, composition, inputProps, output, imageFormat: 'jpeg', jpegQuality: 92, chromiumOptions });
    console.log(`→ ${output}`);
  }
});
