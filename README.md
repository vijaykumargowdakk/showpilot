# Showpilot

![A Showpilot launch video: "This video made itself", words struck through on the beat, then the app in a tilted 3D window](docs/media/showcase.gif)

*A clip from Showpilot's own launch video, cut to an original track and made entirely with Showpilot from
[`examples/showcase`](examples/showcase).*

## Watch it

One 81-second script, rendered every way Showpilot can. Click a picture to play it (sound on).

<table>
  <tr>
    <th>Laptop recording · 16:9</th>
    <th>Desktop app · 9:16</th>
    <th>Mobile recording · 9:16</th>
  </tr>
  <tr>
    <td align="center"><a href="docs/media/videos/showcase-landscape-narrated.mp4"><img src="docs/media/poster-landscape.jpg" width="400" alt="The 16:9 video: the app in a tilted window, filmed at desktop size"></a></td>
    <td align="center"><a href="docs/media/videos/showcase-vertical-narrated.mp4"><img src="docs/media/poster-vertical.jpg" width="150" alt="The 9:16 video made from the desktop recording"></a></td>
    <td align="center"><a href="docs/media/videos/showcase-phone-narrated.mp4"><img src="docs/media/poster-phone.jpg" width="150" alt="The 9:16 video with the app recorded at phone size, in a phone frame"></a></td>
  </tr>
  <tr>
    <td align="center">▶ <a href="docs/media/videos/showcase-landscape-narrated.mp4">Narrated</a> · <a href="docs/media/videos/showcase-landscape-music.mp4">Music only</a></td>
    <td align="center">▶ <a href="docs/media/videos/showcase-vertical-narrated.mp4">Narrated</a> · <a href="docs/media/videos/showcase-vertical-music.mp4">Music only</a></td>
    <td align="center">▶ <a href="docs/media/videos/showcase-phone-narrated.mp4">Narrated</a> · <a href="docs/media/videos/showcase-phone-music.mp4">Music only</a></td>
  </tr>
  <tr>
    <td>The app at desktop size, in a window, for YouTube and your site. The default.</td>
    <td>The desktop app for Shorts, Reels and TikTok: the frame follows the action. <code>layout: 'vertical-desktop'</code></td>
    <td>The app recorded at phone size, so it shows its mobile layout. <code>layout: 'vertical-phone'</code></td>
  </tr>
</table>

- **Narrated or music only.** The same video twice: `render` makes the music-only one, with the words on screen, and
  `dub` adds an AI narrator that runs on your computer and explains as it goes, with the music dipping under it. You
  can also read it in your own voice, or go silent with subtitles.
- **4K.** `size: '4k'` records at twice the pixel density and renders 3840×2160, so text stays sharp. The same moment
  at 1080p (left) and 4K (right):

  <img src="docs/media/4k-detail.jpg" width="820" alt="The same close-up of the app at 1080p, softer, and at 4K, sharp">

**Product demo videos, made by your AI coding assistant.** Ask Claude Code (or Cursor, Copilot, Codex) for a video
of your app. It reads your code and writes the script; Showpilot clicks through the real app in a browser, films it
with a camera that zooms onto every click, adds a narrator and subtitles, and renders a polished video. Change the UI,
ask again, and the whole video is re-shot. No screen recorder, no timeline editing.

## Make a video by asking your AI assistant

**You need** Node 20 or newer and [ffmpeg](https://ffmpeg.org/download.html); for an AI narrator, also Python
3.10–3.12. Windows, macOS and Linux.

**1. Set it up once.** In a terminal, in your app's folder:

```sh
npx showpilot
```

Answer a few questions with the arrow keys. When it asks who writes the script, keep **"My AI coding assistant"**.
It creates a videos folder next to your project (`my-app-videos`, so your code repository stays untouched), installs
Showpilot there with a guide for your assistant, and offers to set up the narrator voice and play samples to pick from.

**2. Ask your assistant.** Open Claude Code (or your assistant) **in that videos folder** and say:

> Make the launch video with Showpilot.

It reads your app's code, asks you anything the setup didn't answer, writes the script, records the app, looks at the
frames, and renders `out/launch/launch.mp4`, with subtitles, a script and a YouTube chapter list. Start your app first
if Showpilot films it from a dev server.

**3. Ask for changes the same way.**

| Say | What happens |
|---|---|
| *Make the opening shorter and punchier.* | It rewrites those lines and renders again. |
| *I changed the settings page. Re-record that chapter.* | Only that chapter is filmed again. |
| *Make a 3-minute walkthrough for new users, silent with subtitles.* | A second video, next to the first. |
| *The narrator says our name wrong: it's "Taskly", like "task-lee".* | It adds the pronunciation and narrates those lines again. |

Prefer to do it yourself? `npx showpilot` opens a menu, and `npx showpilot make launch` runs every step (check,
narrate, record, render) in one go, and makes the narrated version too when the script has spoken lines
(`--music-only` skips it). If something fails, you get a plain sentence saying what to do, and
`npx showpilot doctor` checks your setup.

> **Versions.** `npx showpilot` installs the latest release, **0.3.0**. Background music, `showpilot studio`, 4K and
> vertical video are on `main` and come in the next release; the [changelog](CHANGELOG.md) lists what's new.

## What you get

- **Real app, real clicks.** Playwright drives the page like a person: eased mouse paths, human typing speed, pauses.
- **A camera that directs itself.** Zooms onto clicks and typing, a gliding cursor with click ripples, keycaps for
  shortcuts, callouts, and a macOS-style window on an animated background.
- **A narrator you pick by ear,** running on your computer ([Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) voices,
  on an NVIDIA GPU, Apple Silicon or the CPU). Or your own voice, read over the finished video. Or no voice, with
  subtitles paced for reading and an `.srt` file.
- **Scenes between the takes:** moving text, badges, a closing card, with the app playing behind them.
- **Landscape, 4K or vertical:** 1080p or 4K for YouTube and your site, and 9:16 for Shorts, Reels and TikTok.
- **Launch style by default:** music (an original built-in track, or yours), words slammed in on the beat, a terminal
  and code typing themselves, feature cards, whip and zoom transitions, 3D product shots and sound effects. Prefer it
  calm? `style: 'classic'`.
- **Everything a launch needs:** chapter titles, a YouTube chapter list, thumbnails, background music that dips while
  the narrator speaks, and `showpilot studio` to watch the whole video in your browser before rendering it.

## How it works

```mermaid
flowchart LR
    S["cuts/*.ts<br/>chapters and beats"] --> V["voice<br/>Kokoro, locally"]
    S --> R["record<br/>Playwright drives the app,<br/>screenshots + event log"]
    V --> P["plan<br/>camera, cursor,<br/>captions per frame"]
    R --> P
    P --> X["render<br/>Remotion"]
    X --> O["video.mp4<br/>.srt · script · chapters"]
```

A video is a short script (a *cut*): chapters of *beats*, each a line of narration and the clicks shown while it is
spoken. The stages run one at a time, so recording is never slowed down by anything else on the machine. The browser
it films with downloads by itself the first time (about 700 MB, once).

## Setting it up by hand

`npx showpilot` does all of this for you. To do it yourself, in the repository of the app you want to film:

**1. Pick where it lives.** Either the repository root, or a folder of its own such as `video/` (how
[ReSecArc](https://github.com/vijaykumargowdakk/ReSecArc/tree/main/video) does it). A separate folder keeps Showpilot's
dependencies out of your app's `package.json`, build and tests, so it's the safer choice for an existing project.

```sh
mkdir video && cd video
npm init -y
npm install --save-dev showpilot
npx showpilot new launch
```

On Windows PowerShell, if it says scripts are disabled, use `npm.cmd` and `npx.cmd`, or run
`Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once.

**2. Say how to reach your app.** Run `npx showpilot new launch`; it asks and writes `showpilot.config.ts`. You can also
edit it:

```ts
import { defineConfig } from 'showpilot';

export default defineConfig({
  // Either a running server...                   ...or a production build that Showpilot serves itself
  app: { url: 'http://localhost:5173', ready: '#root main' },   // app: { serve: '../dist', ready: '#root main' },
  brand: { name: 'My App', links: [{ label: 'Try it', url: 'https://my-app.example' }] },
});
```

`ready` is a selector that's on screen once the app has loaded. Add `app.storage` to skip a welcome tour or choose a
theme. Start your dev server, or run your build, before recording. Use fictional demo data.

**3. Make the video.** Ask your AI assistant to *"make the launch video with Showpilot"*, or write the script yourself,
then `npx showpilot check`, `voice`, `record` and `render` as above. Run all of this from the videos folder.

**4. Commit the right things.** Commit `showpilot.config.ts`, `cuts/` (briefs, scripts, actions), `lexicon.json`,
`AGENTS.md` and `.claude/skills/showpilot/`. Don't commit `out/`: it holds recordings and videos, and `new` adds it to
`.gitignore`. Upload the finished video wherever you publish it.

**5. Re-make it after a change.** Rebuild the app, then `npx showpilot record launch` (add `--chapter 3` to re-shoot one
chapter) and `render launch`. Narration is cached, so only lines you changed are spoken again. `npx showpilot listen
launch` checks the narrator said everything as written.

## Who writes the script

| | |
|---|---|
| **Your AI assistant** (the default) | Claude Code, Cursor, Copilot, Codex… It reads your code and tests, asks what it needs, writes the cut, records, checks the frames and renders. `showpilot assistant` installs its guide. [More](docs/assistants.md) |
| **You, in plain words** | A Markdown script: chapters, one paragraph per line, `> do:` notes for what happens on screen. `showpilot script` turns it into a cut. [More](docs/writing-cuts.md#writing-the-script-yourself) |
| **You, out loud** | `showpilot dictate --record`: talk it through, and it's transcribed on your computer into that script. [More](docs/voice.md#dictating-the-script) |
| **You, in TypeScript** | Write `cuts/<id>.ts` directly. [More](docs/writing-cuts.md) |

And the voice: an AI narrator you [pick from samples](docs/voice.md#picking-a-narrator), [your own](docs/voice.md#your-own-voice)
(read the script over the silent video; `showpilot align` places each line), or none, with subtitles.

Try the bundled examples from this repository: `examples/hello` (a silent tour with subtitles, and `quick`, a script
written in Markdown) and `examples/showcase` (the narrated showcase above):

```sh
git clone https://github.com/vijaykumargowdakk/showpilot && cd showpilot && npm install
node bin/showpilot.mjs setup-browser
node bin/showpilot.mjs record tour --project examples/hello
node bin/showpilot.mjs render tour --project examples/hello
```

## A script, briefly

```ts
// cuts/launch.ts: a launch-style cut, timed to the music (120 BPM, the built-in track's tempo)
import { beat, chapter, cut, scene } from 'showpilot';

export default cut({
  id: 'launch',
  title: 'Taskly: launch',
  silent: true,               // music and words on screen; `make` also voices the `speak` lines as a second version
  tempo: { bpm: 120 },
  chapters: [
    scene('Hook', 'punch', [
      beat({ say: 'Your to-dos. *Done.*', speak: 'Meet Taskly. Your to-dos, finally done.', beats: 4 }),
      beat({ say: 'No more *lists.*', speak: false, beats: 4 }),
    ], { props: { strike: ['lists'] } }),
    {
      ...chapter('Adding tasks', [
        beat({
          beats: 6,
          do: async (s) => {
            await s.type(s.page.getByLabel('New task'), 'Record the launch video');
            await s.press('Enter');
          },
        }),
      ]),
      fit: 8,                 // this chapter lasts 8 beats
    },
    scene('Taskly', 'cta', [beat({ beats: 8 })], { props: { command: 'npm create taskly' } }),
  ],
});
```

A **cut** is chapters of **beats**. A scene is drawn (`punch` slams words in on the beat, with `strike` crossing them
out); a chapter records the real app doing what its beats' `do` say, shown as a tilted 3D shot with its title as a
headline. `beats` and `fit` size everything in musical beats, so every cut lands on the music. `showpilot make launch`
renders the music-only video and, from the `speak` lines, the narrated one. Prefer a calm, narration-paced video?
`style: 'classic'`, and each beat lasts as long as its line is spoken: see [writing cuts](docs/writing-cuts.md).

## Documentation

- [Getting started](docs/getting-started.md): install on Windows, macOS or Linux, where files go, uninstalling
- [Starting a video](docs/new-video.md): `showpilot new`, the brief, lengths and tones
- [Let your AI assistant write it](docs/assistants.md): the Claude Code skill and the AGENTS.md guide
- [Writing cuts](docs/writing-cuts.md): chapters, beats, the Studio actions, camera, scenes, b-roll, thumbnails
- [Configuration](docs/configuration.md): `showpilot.config.ts`, brand, app, voice
- [Voice and subtitles](docs/voice.md): picking a narrator, delivery marks, pronunciations, silent cuts, dubbing,
  your own voice, dictation
- [Troubleshooting](docs/troubleshooting.md)

## Where files go

Heavy, shared files (the browser, the voice model and environment, download caches) live in **`SHOWPILOT_HOME`**
(default `~/.showpilot`; set the variable to put it on another drive). Delete that folder to uninstall them.
A project's recordings and videos go to its own `out/` folder, which `showpilot init` adds to `.gitignore`.

## Licence and credits

Showpilot is free and open source under the [MIT licence](LICENSE), created by
**[Vijay Kumar Gowda K](https://github.com/vijaykumargowdakk)**.

**Your videos are yours.** Showpilot adds no watermark, logo or "made with" line, and you don't need to credit it in
the videos you make, commercial or not.

**Building on the code?** You're welcome to, commercially too. The MIT licence asks one thing: keep the copyright
notice and the licence text with any copy or modified version of Showpilot's code that you share or ship.

Showpilot builds on other projects with their own licences:

- [Remotion](https://www.remotion.dev/license) renders the video. It is free for individuals, non-profits and
  companies of up to 3 people; larger companies need a Remotion company licence.
- [Playwright](https://playwright.dev) (Apache-2.0) drives the browser.
- The voice, installed separately by `showpilot setup-voice`: [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M)
  model and library (Apache-2.0), misaki (Apache-2.0), PyTorch (BSD-3-Clause), and espeak-ng (GPL-3.0, bundled by
  espeakng-loader) for words misaki does not know.

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
