// Showpilot's own launch video (about 60 s, no narrator): cut to an original track at 120 BPM, with words slammed in
// on the beat, a terminal, a code editor, the real app (examples/hello, a fictional to-do app), feature cards and the
// formats it renders. The track is made by music/make-track.mjs; `showcase-vertical` is the same video at 9:16.
// npx showpilot record showcase && npx showpilot render showcase
import { beat, chapter, cut, scene, type Chapter, type Cut, type Studio } from 'showpilot';

const BPM = 120;
const task = (s: Studio, title: string) => s.page.getByRole('checkbox', { name: `Done: ${title}` });

/** The real app in use, behind the formats scene. */
async function inUse(s: Studio) {
  await s.wait(0.4);
  await s.type(s.page.getByLabel('New task'), 'Post the launch video');
  await s.press('Enter');
  await s.wait(0.5);
  await s.click(task(s, 'Write the launch post'));
  await s.wait(0.5);
  await s.click(s.page.getByRole('button', { name: 'Open', exact: true }));
  await s.wait(0.6);
  await s.click(s.page.getByRole('button', { name: 'All', exact: true }));
}

// The script on screen in the code scene: a short cut, as an AI assistant would write it.
const SCRIPT = `import { beat, chapter, cut, scene } from 'showpilot';

export default cut({
  id: 'launch',
  tempo: { bpm: 120 },
  chapters: [
    scene('Hook', 'punch', [beat({ say: 'Meet Taskly.', beats: 4 })]),
    chapter('Add a task', [
      beat({
        say: 'Type it. Press Enter.',
        do: async (s) => {
          await s.type(s.page.getByLabel('New task'), 'Ship it');
          await s.press('Enter');
        },
      }),
    ]),
  ],
});`;

export const chapters: Chapter[] = [
  scene('Cold open', 'terminal', [beat({ beats: 12 })], {
    props: {
      title: 'your AI assistant',
      lines: [
        '> Make a 60-second launch video for Showpilot.',
        'Reading the codebase and its tests…',
        '✓ Wrote the script: cuts/launch.ts',
        '$ npx showpilot make launch',
        '✓ Recorded the real app',
        '✓ Rendered out/launch/launch.mp4',
      ],
    },
  }),

  {
    ...scene('Made itself', 'punch', [
      beat({ say: 'This video *made itself.*', beats: 4 }),
      beat({ say: 'No screen recorder.', beats: 3 }),
      beat({ say: 'No timeline.', beats: 2 }),
      beat({ say: 'No editing.', beats: 3 }),
    ], { props: { highlight: ['made', 'itself'], strike: ['recorder', 'timeline', 'editing'] } }),
    transition: 'flash',
  },

  {
    ...scene('The script', 'code', [beat({ say: 'Your AI writes the *script.*', beats: 12 })], {
      props: { title: 'cuts/launch.ts', highlight: ['AI', 'script'], lines: SCRIPT.split('\n') },
    }),
    transition: 'whip',
  },

  {
    ...chapter('It drives your real app', [
      beat({ beats: 5, do: async (s) => s.type(s.page.getByLabel('New task'), 'Record the launch video') }),
      beat({
        beats: 4,
        do: async (s) => {
          await s.press('Enter');
          await s.wait(0.5);
          await s.click(task(s, 'Write the launch post'));
        },
      }),
      beat({
        beats: 6,
        do: async (s) => {
          await s.click(s.page.getByRole('button', { name: 'Open', exact: true }));
          await s.wait(0.6);
          await s.callout(s.page.getByRole('complementary', { name: 'Progress' }), 'Live progress');
          await s.focus(s.page.getByRole('complementary', { name: 'Progress' }), 1.5);
        },
      }),
    ]),
    transition: 'zoom',
    tilt: 9,
    fit: 20,
    headline: 'Showpilot films your real app',
  },

  {
    ...scene('Everything a launch needs', 'cards', [beat({ say: 'Everything a launch needs.', beats: 12 })], {
      props: {
        cards: [
          { kicker: 'Camera', title: 'Zooms onto every click', sub: 'Glide cursor, keycaps, callouts' },
          { kicker: 'Voice', title: 'A narrator on your machine', sub: 'Or your own voice, or subtitles' },
          { kicker: 'Music', title: 'Cut to the beat', sub: 'Transitions and sound, timed to the track' },
          { kicker: 'Script', title: 'Plain TypeScript', sub: 'Your AI writes it, you own it' },
        ],
      },
    }),
    transition: 'whip',
  },

  {
    ...scene('Every format', 'formats', [beat({ say: 'One script. *Every format.*', beats: 12 })], {
      broll: inUse,
      props: {
        highlight: ['format'],
        formats: [
          { shape: 'landscape', label: '16:9 · 1080p or 4K' },
          { shape: 'vertical', label: '9:16 · Shorts, Reels' },
        ],
      },
    }),
    transition: 'zoom',
  },

  {
    ...scene('Run it again', 'terminal', [beat({ say: 'Changed the UI? *Run it again.*', beats: 12 })], {
      props: {
        title: 'zsh',
        highlight: ['again'],
        lines: ['$ npx showpilot make launch', '✓ check    5 chapters, 60 s', '✓ record   the real app, every take', '✓ render   1080p60, subtitles, chapters', '✓ out/launch/launch.mp4'],
      },
    }),
    transition: 'whip',
  },

  {
    ...scene('Yours', 'punch', [beat({ say: 'Free.', beats: 2 }), beat({ say: 'Open source.', beats: 2 }), beat({ say: '*Yours.*', beats: 4 })], {
      props: { highlight: ['yours'] },
    }),
    transition: 'flash',
  },

  {
    ...scene('Showpilot', 'cta', [beat({ beats: 12 })], {
      props: { line: 'Product videos that film themselves.', command: 'npx showpilot' },
    }),
    transition: 'zoom',
  },
];

export const showcase: Omit<Cut, 'id' | 'chapters'> = {
  title: 'Showpilot: product videos that film themselves',
  silent: true,
  tempo: { bpm: BPM },
  sfx: true,
  thumbnail: {
    chapter: 4,
    at: 4,
    crop: { x: 40, y: 100, width: 1300, height: 700 },
    headlines: [{ lines: ['Demo videos', 'that film', 'themselves.'], accentFrom: 1 }],
    chips: ['Auto-zoom', 'Cut to music', '16:9 and 9:16'],
  },
};

export default cut({ id: 'showcase', ...showcase, chapters });
