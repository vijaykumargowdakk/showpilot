# Writing cuts

A **cut** is one video: a list of **chapters**, each a list of **beats**. Cuts live in `cuts/<id>.ts` and export
`cut({ … })` as the default.

There are three ways to get one:
- **Your AI assistant writes it** (see [assistants](assistants.md)). This is the easiest, since it already knows your code.
- **You write the words** in a Markdown script, and Showpilot generates the cut (see
  [below](#writing-the-script-yourself)).
- **You write the TypeScript** directly, as described on this page.

```ts
import { beat, chapter, cut, scene, web } from 'showpilot';

export default cut({
  id: 'tour',              // the file name: cuts/tour.ts
  title: 'Taskly: a quick tour',
  silent: false,           // true: no voice, paced for reading, with an .srt
  chapterTitles: false,    // true: a numbered title at the start of each recorded chapter
  layout: 'vertical-phone', // optional: this video's shape, instead of the config's (see configuration)
  size: '4k',              // optional: this video's size, instead of the config's
  chapters: [ /* … */ ],
  thumbnail: { /* … */ },  // optional, for `showpilot thumbnail`
});
```

## Beats

```ts
beat({
  say: 'Tick a task, | and the progress bar keeps up.',
  do: async (s) => {
    await s.click(s.page.getByRole('checkbox', { name: 'Done: Write the post' }), 'Done');
    await s.focus(s.page.getByRole('complementary', { name: 'Progress' }), 1.6);
  },
  camera: 'auto', // or 'wide', or { focus: box, scale: 1.6 }
  hold: 0.35,     // seconds held after the line
  lead: 0.3,      // seconds between the line starting and the actions starting
});
```

The recorder starts the line, waits `lead`, runs `do`, then holds until the line (plus `hold`) has finished. If the
actions take longer than the line, it says so, and the beat simply lasts longer. In silent cuts a line lasts as long
as it takes to read (2.2 words a second, at least 3 s).

`speak` sets different words for the narrator than the subtitles show, for example when a silent cut written to be
read is later dubbed (see [voice](voice.md#dubbing)). `speak: false` keeps a line on screen only, never spoken.

## Chapters

| Helper | |
|---|---|
| `chapter(title, beats, setup?, { offline? })` | Records the app. `setup` runs before the take starts and is not filmed. `offline: true` lets the app's service worker run, so offline behaviour can be shown. |
| `web(title, url, beats, setup?)` | Records another site, such as your GitHub repository. |
| `scene(title, kind, beats, { props?, broll?, setup? })` | Drawn by the renderer, not recorded (see below). |

A chapter can also have `speed: 5`: its beats are acted, not narrated, and the take plays five times faster with a
timer badge. `voiceover` sets one line spoken over the whole sped-up chapter.

Every chapter is recorded in a fresh browser, so chapters don't depend on each other. Re-shoot one with
`showpilot record <cut> --chapter N`.

## The Studio: actions in `do`

`s.page` is the Playwright page, so any locator works. The Studio's own actions move a visible cursor and tell the
camera what is happening:

| Action | |
|---|---|
| `s.click(locator, label?)` | Glides to the element and clicks it, with a ripple. The camera zooms in. |
| `s.type(locator, text)` | Clicks a field, selects what is there and types at a human pace. |
| `s.press('Control+K')` | Presses keys and shows them as keycaps. |
| `s.hover(locator, seconds?)` | Moves onto an element and rests there. |
| `s.moveTo({ x, y }, seconds?)` | Moves the cursor (app pixels, 1920×1080). |
| `s.focus(locator \| box, scale?)` | Frames something without clicking it. |
| `s.wide()` | Zooms out to the whole window. |
| `s.callout(locator, text)` | Pins a label next to an element until the next beat. |
| `s.drag(from, to, seconds?)` | Drags with the real mouse (moving items, panning). |
| `s.dragAndDrop(locator, to)` | HTML5 drag and drop, delivered as DOM drag events. |
| `s.scroll(dy, seconds?)`, `s.scrollTo(locator)` | Smooth wheel scrolling. |
| `s.goto(url)` | Opens another page in the same tab. |
| `s.download(action, file)` | Runs an action that downloads a file and saves it (e.g. then `s.goto` it). |
| `s.wait(seconds)`, `s.settle()` | Pauses. |
| `s.answer = 'Name'` | What `window.prompt()` is answered with; confirms are accepted. |

Prefer role and label locators (`getByRole`, `getByLabel`), as in Playwright tests: they survive UI changes.

## The camera

With `camera: 'auto'` (the default), clicks, typing and `focus` become shots: the camera springs in to frame them,
follows nearby actions, and zooms out when nothing happens for a while. `camera: 'wide'` holds the whole window for the
beat. Sped-up chapters stay wide.

## Scenes

| Kind | Draws | `props` |
|---|---|---|
| `kinetic` | The narration as big words, each rising in as it is said. | `highlight: ['word', …]` (the brand name is always highlighted) |
| `badges` | The logo and name, then a card per item as its word is spoken, then a tagline. | `badges: [{ word, title, sub? }]`, `tagline: { text, after }` |
| `cta` | The closing card: logo, name, a line, an install command, and `brand.links`. | `line`, `command` (e.g. `'npx showpilot'`, typed into a pill) |
| `punch` | Each beat's line slammed in a word at a time, huge and centred, replacing the one before. | `highlight`, `strike: ['word', …]` (a line is drawn through them) |
| `terminal` | A terminal window typing itself out. | `lines`: `'> …'` a typed prompt, `'$ …'` a typed command, `'✓ …'` a ticked result, anything else output; `title` |
| `code` | An editor typing a file, with line numbers and highlighting. | `lines` (the file's lines), `title` (e.g. the file name) |
| `cards` | Feature cards flying in one after another, in 3D. | `cards: [{ kicker?, title, sub? }]` |
| `formats` | The `broll` recording shown in several frames at once, each with a label. | `formats: [{ shape: 'landscape' \| 'vertical' \| 'square', label }]` |

In `terminal`, `code`, `cards` and `formats`, the beat's line (if any) is shown as a heading above them, so a cut
without a narrator still says what's on screen.

Give a scene `broll` and the app plays behind it while it lasts: in a tilted window beside kinetic text, or blurred
behind badges and the closing card.

```ts
scene('Hello', 'kinetic', [beat({ say: 'Meet *Taskly*.' })], {
  broll: async (s) => {
    await s.type(s.page.getByLabel('New task'), 'Ship it');
    await s.press('Enter');
  },
});
```

## Launch-style videos: cut to music

This is Showpilot's default style (`style: 'launch'`, see [configuration](configuration.md#style)): any cut gets music,
transitions, tilted 3D shots and sound effects. To go all the way, cut it to the music rather than pacing it by a
narrator. Give the cut the music's tempo (120 BPM for the built-in music), and lengths are counted in musical beats, so
every chapter starts on the beat:

```ts
export default cut({
  id: 'launch',
  title: 'Taskly: launch',
  silent: true,                 // no narrator: music and words on screen
  tempo: { bpm: 120 },          // the track's tempo (set music in the config)
  sfx: true,                    // whooshes, impacts and clicks, made by Showpilot
  chapters: [
    scene('Hook', 'punch', [
      beat({ say: 'Your to-dos. *Done.*', beats: 4 }),
      beat({ say: 'No more lists.', beats: 4 }),
    ], { props: { strike: ['lists'] } }),
    { ...chapter('Adding a task', [beat({ beats: 6, do: async (s) => s.type(s.page.getByLabel('New task'), 'Ship it') })]),
      transition: 'zoom', tilt: 9, fit: 8, headline: 'Add anything in one keystroke' },
    { ...scene('Taskly', 'cta', [beat({ beats: 8 })], { props: { command: 'npm create taskly' } }), transition: 'flash' },
  ],
});
```

- **`beats`** on a beat sets how long it lasts, in musical beats (at 120 BPM a beat is half a second). Every scene
  beat needs one. Words land on the beat: a beat apart when there is room, half a beat when the line is long; `|` waits half a
  beat, `||` (or `[pause N]`) a whole beat.
- **`fit`** on a recorded chapter sets its length in beats; the take plays a little faster or slower to fit. Without
  it, a recorded chapter lasts its beats added up (when every beat has `beats`), or its take rounded up to whole
  beats, so the next chapter still starts on the beat.
- **`transition`**: `'whip'` (a pan, blurred sideways), `'zoom'` (through), `'flash'` (a white hit), or `'cut'`.
- **`tilt`** turns a recorded chapter's window away in 3D, easing towards flat, with the camera moving only part of
  the way in, so it reads as a product shot. **`headline`** shows a line over it for its first seconds.
- **`sfx: true`** adds sound effects: a whoosh on transitions, an impact on each punched line, ticks on its words,
  clicks on clicks and keystrokes. They are synthesized by Showpilot (nothing to license), mixed under the music,
  and kept below full scale.
- The background pulses gently on every beat.

`showpilot check` prints the cut's exact length in beats and seconds, says when a scene beat has no `beats`, and
warns when a line has more words than its beats can show (its last words would flash by), with the beats it needs.
Showpilot's own showcase (`examples/showcase`) is made this way, with an original track generated by
`examples/showcase/music/make-track.mjs`, and a 9:16 version (`showcase-vertical`) from the same chapters.

## Thumbnails

```ts
thumbnail: {
  chapter: 2, at: 5,                               // a screenshot 5 s into chapter 2's take
  crop: { x: 40, y: 100, width: 1300, height: 700 },
  headlines: [{ lines: ['Your to-dos,', 'finally', 'under control.'], accentFrom: 1 }],
  chips: ['Fast', 'Simple'],
},
```

`showpilot thumbnail <cut>` writes one 1280×720 JPEG per headline. For a vertical cut it writes a 1080×1920 cover
instead (Shorts and Reels show one): the headline on top and the screenshot below it, in a phone for `vertical-phone`.
There, a crop about as tall as it is wide fills the cover best. `crop` is in the recording's pixels (430×770 for the
phone layout); a crop that reaches past the edge, such as one written for the desktop, shows the whole screen instead.

## Checking a take

`showpilot frames <cut> 2:0 2:1 3:0` puts the screenshots from the end of those beats (chapter:beat, beats from 0)
side by side in `out/<cut>/frames-….jpg`. It's quicker than rendering to see whether an action did what you meant.

## Writing the script yourself

Prefer to write the words and leave the code to someone else? Write `cuts/<id>.script.md`:

```markdown
# Taskly in 30 seconds

## [kinetic] Hello
Thirty seconds. | One app. || <up>Let's go!</up>

## The basics
Add a task: | type it, | and press Enter.
> do: type "Call the designer" into New task and press Enter

Done? | Tick it off, | and watch the progress bar.
> do: tick "Plan the next sprint"

## [web https://github.com/acme/taskly] The code
Here's the repository.

## [cta] That's it
That's Taskly. || Thanks for watching!
```

| Line | |
|---|---|
| `# Title` | The video's title |
| `## Chapter` | A recorded chapter of the app |
| `## [kinetic] …`, `## [badges] …`, `## [cta] …` | A drawn scene |
| `## [web https://…] …` | A recorded web page |
| A paragraph | One narration line, with [delivery marks](voice.md#writing-lines-to-be-spoken) |
| `> do: …` | What happens on screen during the line above, in plain words |

Then:

```sh
npx showpilot script quick
```

This writes `cuts/quick.ts`, regenerated every time, and adds a stub to **`cuts/quick.actions.ts`** for each `> do:`
note. That file is yours: fill in each action with Studio calls (or ask your AI assistant to), and `script` never
changes what you've written there. Actions are matched by their note, so you can rewrite the narration freely. If a
note no longer exists, `script` points out its now-unused action. The example in `examples/hello/cuts/quick.*`
shows all three files.

You can also [dictate](voice.md#dictating-the-script) the script instead of typing it.
