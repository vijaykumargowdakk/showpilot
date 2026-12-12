# Showpilot: project status

*Last updated 2026-12-12.*

## Read first
- This file for status
- [`docs/decisions.md`](docs/decisions.md) for why things are the way they are
- [`CLAUDE.md`](CLAUDE.md) for working rules

## Start here (next session)
0.3.0 is the latest release on npm (`npx showpilot` sets a project up; guided videos are saved outside the code
repository). Releases publish from CI: publishing a GitHub release runs `publish.yml`, which uses npm **Trusted
Publishing** (no token). 0.3.0 went out that way and carries provenance on npm. `docs/RELEASING.md` has the steps.
Everything since 0.3.0 (the launch style as the default, built-in music, motion scenes, vertical video, 4K, `studio`,
narrated and music-only versions from one cut) is on `main` but unreleased: a 0.4.0 release is waiting on the owner.
CI now also records and renders a real video on Linux (`npm run e2e`, the `scenes` cut in `examples/hello`).

## Dev loop
```sh
npm ci                  # not npm install, which rewrites the committed lockfile
node bin/showpilot.mjs setup-browser
npm run ci              # typecheck, lint, unit tests, check of the examples
npm run typecheck       # tsc
npm run lint            # eslint
npm test                # vitest
npm run filemap         # regenerate FILEMAP.md
node bin/showpilot.mjs record tour --project examples/hello   # then: render tour (add --still for one frame)
```

## Milestones
| # | Milestone | Main work | Done when |
|---|-----------|-----------|-----------|
| M1 | 0.1.0 release | Recorder, planner, narration, dubbing, subtitles, CLI | Done (PR #1) |
| M2 | Showcase | `examples/showcase`, README GIF, window titles | Done (PR #7) |
| M3 | Guided videos | `showpilot new`, voice picking, ways to get a script | Done (PR #8) |
| M4 | npm package | Publish `showpilot` (#6) | Done: on npm since 0.2.0; 0.3.0 published from CI with trusted publishing |
| M5 | Roadmap | Video sizes (#2, done: `size: '4k'`, `layout: 'vertical-phone'`, `layout: 'vertical-desktop'`), background music (#3, done: `music` in the config), macOS testing (#4), `studio` live preview (#5, done: `showpilot studio`) | Each issue closed |
| M6 | Polish after M5 | Config values checked (#43, done), a layout per video and a shape question in `showpilot new` (#44, done), vertical thumbnails (#45, done) | Each issue closed |
| M7 | Launch-style videos | Cuts timed to music, motion scenes, transitions, sound effects, and the showcase remade with them (#58, done), then the launch style as the default (#60, done) | Done |
| M8 | Improvement round | `make` makes the narrated version too (#63), CI renders frames end to end (#64), docs on the launch default (#65), `check` warns about crowded beats (#66) | Done |

## Known issues
- Node 20 reached end of life in April 2026, but CI and `engines` still include it, which keeps the test tools on
  Vitest 4 (Vitest 5 needs Node 22.12+). Dropping Node 20 is a decision for the maintainer. When changing
  dependencies, use npm 11 (`npx npm@11 install`): npm 10.9 crashes on this tree.
- npm also lists a `0.0.0-stage` version of `showpilot`. It isn't the `latest` tag, so installs don't get it.
- Recording, rendering and the voice haven't been tested on macOS (Apple Silicon) (#4).
- `showpilot dictate --record` hasn't been tested with live speech; only recorded files and microphone detection
  have.

## Action items for the owner
- Decide on a 0.4.0 release (asked in the Needs You inbox); publishing it (`gh release create v0.4.0`) is yours.
- Dependabot's grouped security PR #62 (terser, a patch update, CI green) waits for your go-ahead.
- Hide the `0.0.0-stage` version: `npm deprecate showpilot@0.0.0-stage "Not a release"` (needs your npm login).
- macOS testing (#4) needs an Apple Silicon machine.
- Try `showpilot dictate --record` with your microphone.
