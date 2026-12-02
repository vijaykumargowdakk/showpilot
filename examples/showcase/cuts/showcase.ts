// Showpilot's own launch video (about 80 s): cut to an original track at 120 BPM, with words slammed in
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
        '> Make a launch video for Showpilot.',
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
      beat({ say: 'No screen recorder.', speak: 'No screen recorder. No timeline. No editing.', beats: 3 }),
      beat({ say: 'No timeline.', speak: false, beats: 2 }),
      beat({ say: 'No editing.', speak: false, beats: 3 }),
    ], { props: { highlight: ['made', 'itself'], strike: ['recorder', 'timeline', 'editing'] } }),
    transition: 'flash',
  },

  {
    ...scene('What it is', 'punch', [beat({ say: 'A *script* in. A product video out.', speak: 'Showpilot turns a short script into a polished product video.', beats: 10 })], {
      props: { highlight: ['script', 'video'] },
    }),
    transition: 'zoom',
  },

  {
    ...scene('How it works', 'cards', [beat({ say: 'How it works.', speak: 'Your AI assistant writes the script. Showpilot drives your real app, directs the camera, and renders the video.', beats: 16 })], {
      props: {
        cards: [
          { kicker: '1 · Script', title: 'Your AI writes it', sub: 'It already knows your codebase' },
          { kicker: '2 · Record', title: 'Drives your real app', sub: 'Clicks and types like a person' },
          { kicker: '3 · Direct', title: 'Plans every shot', sub: 'Camera, cursor, keycaps, callouts' },
          { kicker: '4 · Render', title: 'Finishes the video', sub: 'Voice, music, subtitles, chapters' },
        ],
      },
    }),
    transition: 'whip',
  },

  {
    ...scene('The script', 'code', [beat({ say: 'Your AI writes the *script.*', speak: "It's plain TypeScript. Change anything you like.", beats: 12 })], {
      props: { title: 'cuts/launch.ts', highlight: ['AI', 'script'], lines: SCRIPT.split('\n') },
    }),
    transition: 'whip',
  },

  {
    ...chapter('It drives your real app', [
      beat({ say: 'It drives your real app.', speak: 'Then it drives your real app, like a person.', beats: 5, do: async (s) => s.type(s.page.getByLabel('New task'), 'Record the launch video') }),
      beat({
        say: 'The camera follows every click.',
        beats: 4,
        do: async (s) => {
          await s.press('Enter');
          await s.wait(0.5);
          await s.click(task(s, 'Write the launch post'));
        },
      }),
      beat({
        say: 'Callouts point at what matters.',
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
    ...scene('Narrator on or off', 'cards', [beat({ say: 'Narrator on. *Or off.*', speak: 'Pick an AI narrator by ear, read it in your own voice, or go silent with subtitles. Music dips under the voice.', beats: 16 })], {
      props: {
        highlight: ['off'],
        cards: [
          { kicker: 'AI voice', title: 'A narrator you pick', sub: 'From samples, on your own machine' },
          { kicker: 'Your voice', title: 'Read along', sub: 'Each line is placed for you' },
          { kicker: 'No voice', title: 'Subtitles', sub: 'Paced for reading, with an .srt' },
          { kicker: 'Music', title: 'Your track', sub: 'Dips while the narrator speaks' },
        ],
      },
    }),
    transition: 'whip',
  },

  {
    ...scene('Built for launches', 'cards', [beat({ say: 'Everything a launch needs.', speak: false, beats: 12 })], {
      props: {
        cards: [
          { kicker: 'Camera', title: 'Zooms onto every click', sub: 'Glide cursor, keycaps, callouts' },
          { kicker: 'Motion', title: 'Cut to the beat', sub: 'Transitions and sound, on the music' },
          { kicker: 'Extras', title: 'Thumbnails and chapters', sub: 'From the same script' },
          { kicker: 'Re-shoot', title: 'One command', sub: 'After every UI change' },
        ],
      },
    }),
    transition: 'zoom',
  },

  {
    ...scene('Every format', 'formats', [beat({ say: 'One script. *Every format.*', speak: 'One script makes landscape, 4K and vertical videos.', beats: 12 })], {
      broll: inUse,
      props: {
        highlight: ['format'],
        formats: [
          { shape: 'landscape', label: '16:9 · 1080p or 4K' },
          { shape: 'vertical', label: '9:16 · Shorts, Reels' },
        ],
      },
    }),
    transition: 'whip',
  },

  {
    ...scene('What for', 'punch', [
      beat({ say: 'Launches.', speak: 'Launches, walkthroughs, tutorials, release notes.', beats: 2 }),
      beat({ say: 'Walkthroughs.', speak: false, beats: 2 }),
      beat({ say: 'Tutorials.', speak: false, beats: 2 }),
      beat({ say: '*Release notes.*', speak: false, beats: 2 }),
    ], { props: { highlight: ['release', 'notes'] } }),
    transition: 'flash',
  },

  {
    ...scene('Run it again', 'terminal', [beat({ say: 'Changed the UI? *Run it again.*', speak: 'Changed your UI? Run one command, and the whole video is made again.', beats: 12 })], {
      props: {
        title: 'zsh',
        highlight: ['again'],
        lines: ['$ npx showpilot make launch', '✓ check    13 chapters, 81 s', '✓ record   the real app, every take', '✓ render   1080p60, subtitles, chapters', '✓ out/launch/launch.mp4'],
      },
    }),
    transition: 'whip',
  },

  {
    ...scene('Yours', 'punch', [beat({ say: 'Free.', speak: 'Free, and open source.', beats: 2 }), beat({ say: 'Open source.', speak: false, beats: 2 }), beat({ say: '*Yours.*', speak: false, beats: 4 })], {
      props: { highlight: ['yours'] },
    }),
    transition: 'flash',
  },

  {
    ...scene('Showpilot', 'cta', [beat({ say: 'Showpilot', speak: 'Showpilot. Product videos that film themselves.', beats: 12 })], {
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
