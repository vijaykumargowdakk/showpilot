// A project's showpilot.config.ts: the app to record, how the video is branded, and the narrator.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Cut } from './recorder/script';
import { LAYOUTS, type Layout } from './video/geometry';
import { themeTrack } from './video/theme';
import { PROJECT } from './paths.mjs';

export type VoiceMix = Record<string, number>;

export type Config = {
  app: {
    /** The page to record, e.g. http://localhost:5173. Optional when `serve` is set. */
    url?: string;
    /** A folder of static files (a production build) that Showpilot serves itself while recording. */
    serve?: string;
    /** A CSS selector that is on screen once the app is ready to be filmed. */
    ready?: string;
    /** localStorage values set before the app loads (after clearing storage), e.g. to skip a first-run tour. */
    storage?: Record<string, string>;
    /** Clear localStorage before each take (default true), so every chapter starts from the same state. */
    resetStorage?: boolean;
    colorScheme?: 'light' | 'dark';
    /** The window's title bar text (default: brand.name), e.g. when the video's brand isn't the app's name. */
    title?: string;
  };
  brand: {
    /** Shown in the window title bar, the closing card and the thumbnail. */
    name: string;
    /** A part of the name drawn in the accent colour, e.g. 'Pilot' in 'ShowPilot'. */
    highlight?: string;
    /** Accent colour (CSS), used for highlights, badges and the cursor ripple. Default teal. */
    accent?: string;
    /** A square logo (SVG or PNG), relative to the project folder. Default: the first letter on the accent colour. */
    logo?: string;
    /** Links shown on the closing card, e.g. [{ label: 'Try it', url: 'https://…' }]. */
    links?: { label: string; url: string }[];
  };
  /** The narrator: a Kokoro voice or blend (see `showpilot voices`), speed, and energy 0–1. Omit for silent cuts only. */
  voice?: { mix: VoiceMix; speed: number; energy?: number };
  /** Extra pronunciations, relative to the project folder (merged over the built-in ones). */
  lexicon?: string;
  /**
   * Background music under the whole video, relative to the project folder: your own file (nothing is bundled). It
   * loops if shorter than the video, fades in and out, and dips while the narrator speaks. `volume` shifts it in dB.
   */
  music?: string | { file: string; volume?: number } | false;
  /**
   * 'launch' (default): music (the built-in track unless `music` is set), sound effects, a transition into each
   * chapter, recorded chapters as tilted 3D shots with their title as a headline. 'classic': calm and narration-paced,
   * with none of that unless set. A cut can set its own.
   */
  style?: Style;
  /**
   * '1080p' (default) or '4k'. 4K records the app at twice the pixel density and renders 3840×2160, so text stays sharp
   * (record again after changing it).
   */
  size?: '1080p' | '4k';
  /**
   * 'landscape' (default): a 1920×1080 video of the app at desktop size. 'vertical-phone': a 1080×1920 video (Shorts,
   * Reels) of the app at phone size, so it shows its mobile layout, in a phone-shaped frame. 'vertical-desktop': a
   * 1080×1920 video of the app at desktop size, with the camera following the action across it. Record again after
   * changing it.
   */
  layout?: Layout;
};

export type Music = { file: string; volume: number };

export const defineConfig = (c: Config): Config => c;

export const STYLES = ['launch', 'classic'] as const;
export type Style = (typeof STYLES)[number];

const options = (list: readonly string[]) => list.map((v) => `'${v}'`).join(', ').replace(/, ([^,]*)$/, ' or $1');

export const SIZES = ['1080p', '4k'] as const;
export type Size = (typeof SIZES)[number];

/** A video's shape, size and style: the cut's own, else the config's, else landscape 1080p in the launch style. */
export const videoOf = (config: Pick<Config, 'layout' | 'size' | 'style'>, cut?: Pick<Cut, 'layout' | 'size' | 'style'>): { layout: Layout; size: Size; style: Style } => ({
  layout: cut?.layout ?? config.layout ?? 'landscape',
  size: cut?.size ?? config.size ?? '1080p',
  style: cut?.style ?? config.style ?? 'launch',
});

/** Problems with a `layout` and `size` (from the config or a cut), each a sentence that says what to write instead. */
export function videoProblems(v: { layout?: unknown; size?: unknown; style?: unknown }): string[] {
  const problems: string[] = [];
  const show = (x: unknown) => (typeof x === 'string' ? `'${x}'` : JSON.stringify(x));
  if (v.style !== undefined && !STYLES.includes(v.style as Style)) problems.push(`style: ${show(v.style)} isn't a style; use ${options(STYLES)}`);
  if (v.layout !== undefined && !LAYOUTS.includes(v.layout as Layout)) problems.push(`layout: ${show(v.layout)} isn't a layout; use ${options(LAYOUTS)}`);
  if (v.size !== undefined && !SIZES.includes(v.size as Size)) problems.push(`size: ${show(v.size)} isn't a size; use ${options(SIZES)}`);
  return problems;
}


/**
 * Values the config's types allow but nothing checks at run time (the config isn't type-checked when it runs), each
 * as a sentence that says what to write instead. Empty when the config is fine.
 */
export function configProblems(c: Config): string[] {
  const problems = videoProblems(c);
  const show = (v: unknown) => (typeof v === 'string' ? `'${v}'` : JSON.stringify(v));
  if (c.app.colorScheme !== undefined && c.app.colorScheme !== 'light' && c.app.colorScheme !== 'dark') problems.push(`app.colorScheme: ${show(c.app.colorScheme)} isn't a colour scheme; use 'light' or 'dark'`);
  const m = c.music as unknown;
  if (m !== undefined && m !== false && typeof m !== 'string') {
    const o = m as { file?: unknown; volume?: unknown } | null;
    if (!o || typeof o !== 'object' || typeof o.file !== 'string') problems.push(`music: give a file, e.g. music: 'assets/track.mp3' or music: { file: 'assets/track.mp3', volume: -3 }`);
    else if (o.volume !== undefined && (typeof o.volume !== 'number' || !Number.isFinite(o.volume))) problems.push(`music.volume: ${show(o.volume)} isn't a number of dB, e.g. volume: -3`);
  }
  return problems;
}

export const PALETTE = { accent: '#5eead4' };

let loaded: Config | undefined;

/** A module's URL; `fresh` makes Node load it again rather than reuse the copy it imported before. */
const moduleUrl = (file: string, fresh: boolean) => `${pathToFileURL(file).href}${fresh ? `?v=${Date.now()}` : ''}`;

/** The project's config (showpilot.config.ts in the project folder). `fresh` reads it again after an edit. */
export async function loadConfig(fresh = false): Promise<Config> {
  if (loaded && !fresh) return loaded;
  const file = path.join(PROJECT, 'showpilot.config.ts');
  if (!existsSync(file)) throw new Error(`No showpilot.config.ts in ${PROJECT}. Run \`showpilot init\` there, or pass --project <dir>.`);
  const c = (await import(moduleUrl(file, fresh))).default as Config;
  if (!c?.app || !c.brand?.name) throw new Error(`${file} must export default defineConfig({ app, brand: { name } })`);
  if (!c.app.url && !c.app.serve) throw new Error(`${file}: set app.url, or app.serve to a folder of static files`);
  const problems = configProblems(c);
  if (problems.length) throw new Error(`${file}:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  loaded = c;
  return c;
}

/** Problems with a cut's values that its types allow but nothing checks at run time: layout, size, and music timing. */
export function cutProblems(cut: Cut): string[] {
  const problems = videoProblems(cut);
  const positive = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
  if (cut.tempo !== undefined && !positive(cut.tempo?.bpm)) problems.push(`tempo.bpm: give the music's tempo as a number above 0, e.g. tempo: { bpm: 120 }`);
  cut.chapters.forEach((c, i) => {
    if (c.fit !== undefined && !positive(c.fit)) problems.push(`chapter ${i + 1} (${c.title}): fit is a number of beats above 0`);
    c.beats.forEach((b, j) => {
      if (b.beats !== undefined && !positive(b.beats)) problems.push(`chapter ${i + 1} (${c.title}), beat ${j + 1}: beats is a number of beats above 0`);
    });
  });
  return problems;
}

/** A cut from the project's cuts/ folder. `fresh` reads it again after an edit. */
export async function loadCut(id: string | undefined, fresh = false): Promise<Cut> {
  if (!id) throw new Error('Which cut? Pass its name, e.g. `showpilot record tour` for cuts/tour.ts');
  const file = path.join(PROJECT, 'cuts', `${id}.ts`);
  if (!existsSync(file)) throw new Error(`No cut named "${id}" (expected ${file})`);
  const cut = (await import(moduleUrl(file, fresh))).default as Cut;
  if (!cut?.chapters) throw new Error(`${file} must export default cut({ id, title, chapters })`);
  const problems = cutProblems(cut);
  if (problems.length) throw new Error(`${file}:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  return cut;
}

/** A path from the config, relative to the project folder. */
export const fromProject = (p: string) => path.resolve(PROJECT, p);

/** The configured music, with its file resolved and checked, or undefined when there is none. */
export function musicOf(c: Config): Music | undefined {
  if (!c.music) return undefined;
  const { file, volume = 0 } = typeof c.music === 'string' ? { file: c.music } : c.music;
  const resolved = fromProject(file);
  if (!existsSync(resolved)) throw new Error(`music: no file at ${resolved}`);
  return { file: resolved, volume };
}

/**
 * The music for a video of `seconds`: the project's own, or in the launch style the built-in track (made to that
 * length); none in the classic style without `music`, or with `music: false`.
 */
export function musicFor(c: Config, cut: Pick<Cut, 'style'>, seconds: number): (Music & { builtIn?: boolean }) | undefined {
  if (c.music === false) return undefined;
  const own = musicOf(c);
  if (own) return own;
  return videoOf(c, cut).style === 'launch' ? { file: themeTrack(path.join(PROJECT, 'out'), seconds), volume: 0, builtIn: true } : undefined;
}
