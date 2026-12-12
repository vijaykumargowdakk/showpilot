// showpilot make <cut>: the whole pipeline in one command, stage by stage (they never run together): check, narrate
// (AI-narrated cuts), record, render, and the thumbnail if the cut has one. A silent cut with `speak` lines (a
// launch-style video with a narrator) is also voiced and dubbed after rendering, giving a music-only and a narrated
// video; `--music-only` skips that. Anything that fails stops the run with the stage's own message. `--from <stage>`
// (record, render, voice, dub, ...) skips the stages before it.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { loadConfig, loadCut } from '../config';
import { OUT, PKG } from '../paths.mjs';
import { makeStages, STAGES, type Stage } from './make-stages';

const args = process.argv.slice(2);
const cut = await loadCut(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--from'));
const from = args.includes('--from') ? args[args.indexOf('--from') + 1] : 'check';
if (!(STAGES as readonly string[]).includes(from)) throw new Error(`--from must be one of ${STAGES.join(', ')}`);

const config = await loadConfig();
const { stages, dubbed: narrate, noVoice } = makeStages(cut, { voice: !!config.voice, musicOnly: args.includes('--music-only'), from: from as Stage });
if (noVoice) console.log('This cut has spoken lines, but showpilot.config.ts has no voice, so only the music-only video is made (`showpilot voices` picks one).');
const bin = path.join(PKG, 'bin', 'showpilot.mjs');
console.log(`Making "${cut.title}": ${stages.join(' → ')}\n`);
for (const [i, stage] of stages.entries()) {
  console.log(`\n[${i + 1}/${stages.length}] ${stage}`);
  const r = spawnSync(process.execPath, [bin, stage, cut.id], { stdio: 'inherit', env: process.env });
  if (r.status) throw new Error(`the ${stage} stage failed (see above). Fix it and run \`showpilot make ${cut.id} --from ${stage}\` to continue from there.`);
}
console.log(
  `\nDone. Your video is in ${path.join(OUT, cut.id)}: ${cut.id}.mp4${narrate ? ` (music only), ${cut.id}-voiced.mp4 (narrated)` : ''}, ${cut.id}.srt, ${cut.id}-script.md and chapters.txt.`,
);
