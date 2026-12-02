# Configuration

Each project has a `showpilot.config.ts` at its root:

```ts
import { defineConfig } from 'showpilot';

export default defineConfig({
  app: {
    url: 'http://localhost:5173', // or serve: '../dist' to have Showpilot serve a build itself
    ready: '#root main',          // filmed once this is on screen
    storage: { 'my-app:tour-seen': 'true' }, // localStorage set before the app loads
  },
  brand: {
    name: 'Taskly',
    highlight: 'ly',              // drawn in the accent colour
    accent: '#818cf8',
    logo: 'public/logo.svg',      // square SVG or PNG; default is the first letter on the accent colour
    links: [{ label: 'Try it', url: 'https://taskly.example' }],
  },
  voice: { mix: { am_fenrir: 0.7, am_eric: 0.3 }, speed: 0.92, energy: 1 },
  lexicon: 'lexicon.json',
  music: 'assets/track.mp3',      // or { file: 'assets/track.mp3', volume: -3 }, or false for none
  style: 'launch',                // the default; or 'classic'
  size: '4k',                     // or '1080p' (the default)
  layout: 'vertical-phone',       // or 'vertical-desktop', or 'landscape' (the default)
});
```

## `app`

| Option | |
|---|---|
| `url` | The page to record. Start your dev or preview server first. |
| `serve` | A folder of static files (a production build), relative to the project. Showpilot serves it on a free port while recording, with a fallback to `index.html` for single-page apps. Use either this or `url`. |
| `ready` | A CSS selector. Each take starts once it is on screen. Without it, takes start at the page's `load` event. |
| `storage` | localStorage keys and values set before the app's scripts run, for example to skip a welcome tour or pick a theme. |
| `resetStorage` | Clear localStorage before each take (default `true`), so every chapter starts from the same state. Storage is reset once per take, not on every reload, so a chapter can show that the app keeps its work. |
| `colorScheme` | `'light'` (default) or `'dark'`, for apps that follow the system theme. |
| `title` | The text in the window's title bar (default: `brand.name`). Useful when the video's brand isn't the app's name. |

Recordings are 1920×1080 at a pixel density of 1, rendered at 1080p60, unless `size` is `'4k'` or `layout` is vertical.

## `brand`

`name` appears in the window's title bar, on the closing card, in badges scenes and on the thumbnail, and is
highlighted wherever kinetic text says it. `accent` themes the highlights, badges, chapter titles, click ripples and
the background glow. `links` are shown on the closing card.

## `voice`

A [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) voice, or a blend of several, with `speed` (1 is normal,
0.92 slightly slower and more deliberate) and `energy` (0–1: a livelier pace, a small pitch lift and stronger
stress). `showpilot voices` renders a sample of each voice so you can choose by ear. See [voice](voice.md).

Silent cuts don't need a voice.

## `lexicon`

A JSON file of written form → spoken form, merged over the built-in list (keyboard shortcuts, common acronyms,
file names). Subtitles keep the written form. See [voice](voice.md#pronunciation).

## `music`

A music file (MP3, WAV, M4A, or anything ffmpeg reads), relative to the project, played under the whole video. Use a
track you have the rights to.

Without `music`, a video in the launch style (the default) gets **Showpilot's built-in music**: an original electronic
track at 120 BPM, synthesized for that video's length, with a build-up, a drop, lighter stretches and an outro that
ends with the video (videos over 4 minutes get a 2-minute groove that loops). Nothing needs licensing, and it is the
same on every render. `music: false` turns music off; the
classic style has none unless you set it.

- It **loops** if it is shorter than the video, **fades in** over 1.5 s and **fades out** over the last 3 s.
- Under narration it sits at about -24 LUFS, well below the voice (-16), and **dips** a further 12 dB while the
  narrator speaks: it goes down just before each line and comes back up just after. Lines less than 1.5 s apart
  share one dip, so the music doesn't bob up between sentences.
- In a silent cut it is the only sound, so it plays at -16 LUFS without dips. When you `dub` or `align` the cut
  later, the voiced version gets the music again, dipping under the new narration.
- `volume` moves it up or down in dB, for a track that should sit louder or quieter (e.g. `volume: -3`).
- `render --clean` and `--still` leave it out.

The level is measured from the track itself, so a quiet acoustic piece and a loud electronic one end up at the
same loudness.

## `size`

`'1080p'` (the default) or `'4k'`. With `'4k'`, `record` captures the app at twice the pixel density (the page is
still laid out at 1920×1080, so it looks the same, only sharper), and `render` makes a 3840×2160 video, stills
included. Record again after changing it: `render` says so if a chapter was recorded at the old size. 4K renders
take about four times as long.

`render --4k` still makes a one-off `<cut>-4k.mp4` from a 1080p recording, but the picture is only scaled up, so text
is soft; it says so when you use it.

## `layout`

The shape of the video.

- `'landscape'` (the default): 1920×1080, the app at desktop size in a Mac-style window.
- `'vertical-phone'`: 1080×1920 for YouTube Shorts, Instagram Reels and TikTok. The app is recorded at a large
  phone's size (430×770 CSS pixels, at 3× pixel density), so it shows its **mobile layout**, inside a phone-shaped
  frame with a status bar. The camera zooms less, since the phone already fills the frame's width. Scenes stack: the
  opening words sit above the app, badges form one column, the closing card's links stack.

  This only looks good if the app has a usable mobile layout: one that doesn't scroll sideways at 430 pixels wide. A
  cut written for desktop may need changes too, where buttons move on a small screen (for example into a ☰ menu).
- `'vertical-desktop'`: 1080×1920, the app at desktop size (1920×1080, captured at 2×), drawn larger than the frame is
  wide. The frame shows a slice of the window about 860 app pixels across, at full height, with room for captions
  under it; the camera moves to each action, and between actions it stays where the last one was instead of going back
  to the middle. It works for any app, including desktop-only ones, and the same cut works unchanged; what's on screen
  at once is a part of the page, so overview moments (a whole dashboard) show less than in landscape.

Record again after changing `layout`: a take recorded for one layout can't be rendered in another, and `render` says
so. `size: '4k'` works with it (2160×3840).

A cut can set its own `layout` and `size`, which win over the config's, so one project can make a landscape video and a
vertical Short of the same app: `cut({ id: 'short', layout: 'vertical-phone', … })`. `showpilot new` asks for the
shape and writes it into the brief; `showpilot script` and AI assistants put it in the cut.

`showpilot check <cut>` prints the video's size and layout, and stops on a `layout` or `size` it doesn't know.

## `style`

How videos look and sound by default. A cut can set its own (`cut({ style: 'classic', … })`).

- `'launch'` (the default): music (yours, or the built-in track), sound effects, a whip or zoom transition into each
  chapter, recorded chapters shown as tilted 3D shots with their title as a headline, and a dot-grid background. Each
  can still be changed per chapter (`transition: 'cut'`, `tilt: 0`, `headline`) or per cut (`sfx: false`), and
  `music: false` turns the music off. Cut to the music's beat (`tempo`), with the launch scenes, it is the style of
  Showpilot's own showcase: see [launch-style videos](writing-cuts.md#launch-style-videos-cut-to-music).
- `'classic'`: calm and paced by the narration, in a flat window, with no music or effects unless you set them.

## Environment variables

| Variable | |
|---|---|
| `SHOWPILOT_HOME` | Where the browser, the voice and every cache live (default `~/.showpilot`). |
| `SHOWPILOT_VENV` | Use an existing Python environment that already has Kokoro and torch. |
| `SHOWPILOT_PYTHON` | The Python that `setup-voice` creates the environment with. |
| `RENDER_CONCURRENCY` | Render threads (default: half the CPU threads). |
