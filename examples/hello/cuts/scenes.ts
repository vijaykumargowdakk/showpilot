// One of every scene, plus a recorded chapter, timed to the music: a reference for writing launch-style cuts, and the
// cut CI records and renders end to end (scripts/e2e.mjs). About 28 s at 120 BPM, in the default launch style.
// npx showpilot record scenes && npx showpilot render scenes
import { beat, chapter, cut, scene, type Studio } from 'showpilot';

const task = (s: Studio, title: string) => s.page.getByRole('checkbox', { name: `Done: ${title}` });

/** The app in use, behind the formats scene. */
async function inUse(s: Studio) {
  await s.wait(0.3);
  await s.type(s.page.getByLabel('New task'), 'Try every scene');
  await s.press('Enter');
  await s.wait(0.4);
  await s.click(task(s, 'Write the launch post'));
}

export default cut({
  id: 'scenes',
  title: 'Taskly: every scene',
  silent: true,
  tempo: { bpm: 120 },
  chapters: [
    scene('Terminal', 'terminal', [beat({ beats: 8 })], {
      props: { title: 'zsh', lines: ['> Make a video of Taskly.', 'Reading the app…', '✓ Wrote cuts/launch.ts', '$ npx showpilot make launch'] },
    }),
    scene('Punch', 'punch', [beat({ say: 'Your to-dos. *Done.*', beats: 3 }), beat({ say: 'No more lists.', beats: 3 })], {
      props: { highlight: ['done'], strike: ['lists'] },
    }),
    scene('Kinetic', 'kinetic', [beat({ say: 'Meet *Taskly*.', beats: 4 })]),
    scene('Code', 'code', [beat({ say: 'A script, not a timeline.', beats: 6 })], {
      props: { title: 'cuts/launch.ts', lines: ["import { cut } from 'showpilot';", '', "export default cut({ id: 'launch', title: 'Taskly' });"] },
    }),
    {
      ...chapter('Adding tasks', [beat({ beats: 6, do: async (s) => s.type(s.page.getByLabel('New task'), 'Ship the release') })]),
      fit: 8,
    },
    scene('Cards', 'cards', [beat({ say: 'Everything in one place.', beats: 6 })], {
      props: { cards: [{ kicker: 'Fast', title: 'One keystroke' }, { kicker: 'Simple', title: 'Nothing to learn' }] },
    }),
    scene('Formats', 'formats', [beat({ say: 'Every format.', beats: 6 })], {
      broll: inUse,
      props: { formats: [{ shape: 'landscape', label: '16:9' }, { shape: 'vertical', label: '9:16' }] },
    }),
    scene('Badges', 'badges', [beat({ say: 'Fast and simple.', beats: 6 })], {
      props: { badges: [{ word: 'fast', title: 'Fast' }, { word: 'simple', title: 'Simple' }] },
    }),
    scene('Taskly', 'cta', [beat({ say: 'Taskly', beats: 6 })], { props: { line: 'Your to-dos, done.', command: 'npm create taskly' } }),
  ],
});
