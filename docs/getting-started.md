# Getting started

## What you need

| | Windows | macOS | Linux |
|---|---|---|---|
| Node 20 or later | [nodejs.org](https://nodejs.org) | `brew install node` | your package manager or nodejs.org |
| ffmpeg on the PATH | [ffmpeg.org builds](https://ffmpeg.org/download.html) (a *full* build includes Rubber Band) | `brew install ffmpeg` | `apt install ffmpeg` (or similar) |
| Python 3.10–3.12, only for narration | [python.org](https://www.python.org/downloads/) | `brew install python@3.12` | `apt install python3.12 python3.12-venv` |

The narrator runs on an NVIDIA GPU (CUDA) when there is one, on the Apple GPU on Apple Silicon, and on the CPU
otherwise. The CPU is a few times slower, which is still fine for a few minutes of narration.

Showpilot uses ffmpeg's **Rubber Band** filter for stressed words and the energy lift in the voice. Without it the
narration still works, just a little plainer; `showpilot doctor` tells you which you have.

## Install

In the project you want to film (or in a folder of its own):

```sh
npm install --save-dev showpilot
npx showpilot setup-browser
npx showpilot new
npx showpilot doctor
```

`new` asks what the video is for, how long it should be, its tone, who narrates it and who writes the script, then
sets everything up (see [starting a video](new-video.md)). `npx showpilot init` makes a minimal project instead. It creates:

- `showpilot.config.ts`: the app to record, the brand, the narrator (see [configuration](configuration.md))
- `cuts/tour.ts`: a first script (see [writing cuts](writing-cuts.md))
- an `out/` line in `.gitignore`

Optional, for narration:

```sh
npx showpilot setup-voice   # creates the Python environment and downloads Kokoro
npx showpilot voices        # listen to the narrators and pick one (page button or number)
npx showpilot setup-voice --dictation   # optional: dictate scripts and align your own voice
```

`setup-voice` looks for Python 3.12, 3.11 or 3.10 on the PATH; set `SHOWPILOT_PYTHON` to use a specific one.

## Make a video

```sh
npx showpilot check tour      # quick: loads everything, lists chapters, no browser
npx showpilot voice tour      # narrated cuts only, and before recording
npx showpilot record tour     # one take per chapter (--chapter 3 re-shoots one, --from 3 resumes)
npx showpilot render tour     # out/tour/tour.mp4, tour.srt, tour-script.md, chapters.txt
```

Or all of it in one go: `npx showpilot make tour`, which also makes the narrated version when the script has spoken
lines.

Videos come in the **launch style** by default: music (Showpilot's built-in track, or yours), sound effects,
transitions, and the app as tilted 3D shots. For a calm, narration-paced video, set `style: 'classic'` in
`showpilot.config.ts` (see [configuration](configuration.md#style)).

Check a layout before a long render with `npx showpilot render tour --still 120,900` (frame numbers at 60 fps).

To watch the whole cut before rendering, `npx showpilot studio tour` opens it in
[Remotion Studio](https://www.remotion.dev/docs/studio) in your browser, straight from the recording: play it, scrub
the timeline and step frame by frame, with the camera, cursor, captions and narration as they will be rendered.
The config's background music plays too, dipping under the narration as it will in the render (its level is
approximate in the preview). Save the cut or `showpilot.config.ts` while
Studio is open and the page reloads with the change (scene words, holds, the brand); new actions need a new
`record`. `--port 3001` picks another port, `--no-open` doesn't open the browser. Studio isn't a heavy stage, so it
can stay open while you record or render.

The stages run one at a time and hold a lock, so starting a render while a recording runs is refused rather than
slowing the recording down.

## Where everything goes

| What | Where |
|---|---|
| The browser, the Python environment, the voice model, download caches, temp files | `SHOWPILOT_HOME`, default `~/.showpilot` |
| A project's recordings, narration, renders, thumbnails | `<project>/out/` |

Set `SHOWPILOT_HOME` to keep the heavy files elsewhere, for example on a second drive:

```sh
# macOS / Linux
export SHOWPILOT_HOME=/Volumes/Data/showpilot
# Windows (PowerShell)
setx SHOWPILOT_HOME D:\showpilot
```

`npx showpilot where` lists each location with its size. To uninstall, delete `SHOWPILOT_HOME` and remove the
package; your projects' `out/` folders hold only their own videos.

Already have a Python environment with Kokoro and torch? Point `SHOWPILOT_VENV` at it to skip the download.

## Where your videos are saved

`npx showpilot` never writes into your code repository unless you ask it to. It asks where to save the videos and
suggests a folder next to your project (for `my-app`, that is `my-app-videos`). Showpilot is installed there, not in
your app, so your `package.json`, build and git history stay as they are. Showpilot remembers the link, so running
`npx showpilot` in `my-app` again opens its videos; an AI assistant reads your app's code through the `source:` line
in the brief.

The narrator voice and the browser live once in `SHOWPILOT_HOME`, shared by every project: starting a video for a
second app downloads nothing again.
