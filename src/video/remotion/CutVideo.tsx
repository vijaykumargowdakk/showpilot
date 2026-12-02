import { createContext, useContext, type CSSProperties } from 'react';
import { AbsoluteFill, getRemotionEnvironment, Html5Audio, Img, interpolate, Sequence, Series, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { geometryFor, toStage } from '../geometry';
import { ALONE, BED, duckGain, fadeGain, narrationSpans } from '../music';
import type { Brand, ChapterPlan, RenderPlan } from '../plan';
import { Background } from './Background';
import { Callouts, Captions, Cursor, Keycaps, Ripples } from './Overlays';
import { GeometryContext, isTall, useGeometry } from './layout';
import { BadgesScene, CtaScene, KineticScene, SpeedBadge } from './Scenes';
import { BeatGlow, CardsScene, CodeScene, FormatsScene, PunchScene, TerminalScene } from './Motion';
import type { CutProps } from './Root';
import { C, DISPLAY, FONT, themeVars } from './theme';

const BrandContext = createContext<Brand>({ name: '' });

function TitleBar({ title }: { title?: string }) {
  const brand = useContext(BrandContext);
  const { WIN, layout } = useGeometry();
  if (layout === 'vertical-phone') {
    // A phone's status bar: the time, the page's title, and the usual icons.
    return (
      <div style={{ height: WIN.titlebar, background: C.titlebar, display: 'flex', alignItems: 'center', padding: '0 28px', color: C.muted, font: `600 18px ${FONT}` }}>
        <span style={{ width: 90 }}>9:41</span>
        <span style={{ flex: 1, textAlign: 'center', fontWeight: 500 }}>{title ?? brand.windowTitle ?? brand.name}</span>
        <span style={{ width: 90, textAlign: 'right', letterSpacing: 2 }}>▂▄▆ ▮</span>
      </div>
    );
  }
  return (
    <div style={{ height: WIN.titlebar, background: C.titlebar, display: 'flex', alignItems: 'center', padding: '0 16px', borderBottom: `1px solid ${C.border}` }}>
      {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
        <span key={c} style={{ width: 13, height: 13, borderRadius: '50%', background: c, marginRight: 9 }} />
      ))}
      <span style={{ flex: 1, textAlign: 'center', marginRight: 66, color: C.muted, font: `500 15px ${FONT}` }}>{title ?? brand.windowTitle ?? brand.name}</span>
    </div>
  );
}

function Narration({ plan }: { plan: ChapterPlan }) {
  return (
    <>
      {plan.audio.map((a) => (
        <Sequence key={a.f} from={a.f} layout="none">
          <Html5Audio src={staticFile(a.src)} />
        </Sequence>
      ))}
    </>
  );
}

/** A numbered chapter title at the top left, for the first few seconds of a chapter in long cuts. */
function ChapterTitle({ number, title, frame }: { number: number; title: string; frame: number }) {
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 10, fps, config: { damping: 16 } }) * interpolate(frame, [4.2 * fps, 4.6 * fps], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 60, top: 36, display: 'flex', alignItems: 'center', gap: 14, opacity: s, transform: `translateY(${(1 - s) * -16}px)`, font: `600 30px ${FONT}` }}>
      <span style={{ padding: '6px 16px', borderRadius: 999, background: C.accent, color: C.bg0, fontVariantNumeric: 'tabular-nums' }}>{String(number).padStart(2, '0')}</span>
      <span style={{ padding: '6px 20px', borderRadius: 999, background: 'rgba(5,11,20,0.85)', color: C.ink, border: `1px solid ${C.border}` }}>{title}</span>
    </div>
  );
}

/** The Mac-style window with a recorded screenshot, and the cursor and click ripples drawn over it. */
function AppWindow({ plan, frame, style }: { plan: ChapterPlan; frame: number; style?: CSSProperties }) {
  const { WIN, VIEW, K } = useGeometry();
  return (
    <div style={{ width: WIN.w, height: WIN.h + WIN.titlebar, overflow: 'hidden', background: '#fff', ...style }}>
      <TitleBar title={plan.window} />
      <div style={{ position: 'relative', width: WIN.w, height: WIN.h }}>
        <Img src={staticFile(`${plan.dir}/${plan.files[plan.shot[Math.min(frame, plan.frames - 1)]]}`)} style={{ width: WIN.w, height: WIN.h, display: 'block' }} />
        {/* Overlays in app pixels, scaled into the window. */}
        <div style={{ position: 'absolute', left: 0, top: 0, width: VIEW.w, height: VIEW.h, transform: `scale(${K})`, transformOrigin: '0 0' }}>
          <Ripples plan={plan} frame={frame} />
          <Callouts plan={plan} frame={frame} />
          <Cursor plan={plan} frame={frame} />
        </div>
      </div>
    </div>
  );
}

/** Opening b-roll: the app slides in on the right, tilted towards the words, and floats gently while they play. */
function SideWindow({ plan }: { plan: ChapterPlan }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 70 } });
  const out = interpolate(frame, [plan.frames - 14, plan.frames], [1, 0], { extrapolateLeft: 'clamp' });
  const float = Math.sin(frame / 95) * 8;
  const g = useGeometry();
  const { OUT, WIN } = g;
  if (isTall(g)) {
    // Below the words: the app rises in, tilted back a little, at most 90% of the frame's width.
    const scale = Math.min(0.62, (0.9 * OUT.w) / WIN.w);
    return (
      <AbsoluteFill style={{ perspective: 2400, opacity: out }}>
        <div style={{ position: 'absolute', left: (OUT.w - WIN.w) / 2, top: OUT.h * 0.4 + float, transformOrigin: '50% 0', transform: `translateY(${(1 - enter) * 700}px) rotateX(${10 + 14 * (1 - enter)}deg) scale(${scale})` }}>
          <AppWindow plan={plan} frame={frame} style={{ borderRadius: 44, boxShadow: `0 50px 140px rgba(0,0,0,0.6), 0 0 0 10px #0b1118, 0 0 0 11px ${C.border}` }} />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ perspective: 2400, opacity: out }}>
      <div style={{ position: 'absolute', left: 790, top: (OUT.h - WIN.h - WIN.titlebar) / 2 + float, transformOrigin: '0 50%', transform: `translateX(${(1 - enter) * 700}px) rotateY(${12 + 14 * (1 - enter)}deg) rotateX(2deg) scale(0.78)` }}>
        <AppWindow plan={plan} frame={frame} style={{ borderRadius: 16, boxShadow: `0 50px 140px rgba(0,0,0,0.6), 0 0 0 1px ${C.border}` }} />
      </div>
    </AbsoluteFill>
  );
}

/** B-roll behind a scene's text: the app fills the frame, blurred and dimmed, with a slow push-in. */
function Backdrop({ plan }: { plan: ChapterPlan }) {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 20, plan.frames - 20, plan.frames], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const zoom = 1.22 + 0.08 * (frame / plan.frames);
  const { OUT } = useGeometry();
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <div style={{ position: 'absolute', left: OUT.w / 2, top: OUT.h / 2, transform: `translate(-50%, -50%) scale(${zoom})`, filter: 'blur(4px) brightness(0.62) saturate(0.9)' }}>
        <AppWindow plan={plan} frame={frame} />
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(5,11,20,0.25) 0%, rgba(5,11,20,0.7) 80%)` }} />
    </AbsoluteFill>
  );
}

function SceneChapter({ plan }: { plan: ChapterPlan }) {
  const brand = useContext(BrandContext);
  const broll = plan.files.length > 0;
  return (
    <AbsoluteFill>
      {broll && plan.scene === 'kinetic' && <SideWindow plan={plan} />}
      {broll && plan.scene !== 'kinetic' && plan.scene !== 'formats' && <Backdrop plan={plan} />}
      {plan.scene === 'kinetic' && <KineticScene plan={plan} brand={brand} side={broll} />}
      {plan.scene === 'badges' && <BadgesScene plan={plan} brand={brand} />}
      {plan.scene === 'cta' && <CtaScene plan={plan} brand={brand} />}
      {plan.scene === 'punch' && <PunchScene plan={plan} brand={brand} />}
      {plan.scene === 'terminal' && <TerminalScene plan={plan} brand={brand} />}
      {plan.scene === 'code' && <CodeScene plan={plan} brand={brand} />}
      {plan.scene === 'cards' && <CardsScene plan={plan} brand={brand} />}
      {plan.scene === 'formats' && <FormatsScene plan={plan} brand={brand} />}
      <Narration plan={plan} />
    </AbsoluteFill>
  );
}

/** The chapter's sound effects, each from its frame (see sfx.ts). */
function Sfx({ plan }: { plan: ChapterPlan }) {
  return (
    <>
      {(plan.sfx ?? []).map((s, i) => (
        <Sequence key={i} from={s.f} layout="none">
          <Html5Audio src={staticFile(`_sfx/${s.kind}.wav`)} volume={s.gain} />
        </Sequence>
      ))}
    </>
  );
}

/** Motion blur along x (a whip pan) or all round, as an SVG filter: CSS blur can't go one way. */
function BlurFilter({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }}>
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation={`${x.toFixed(1)} ${y.toFixed(1)}`} />
      </filter>
    </svg>
  );
}

const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/**
 * A chapter's entrance and exit: a whip pan (in from the right, out to the left, blurred sideways), a zoom through
 * (in from large, out growing and fading), or a white flash in. The exit is the next chapter's transition, so the two
 * read as one move across the cut.
 */
function Moving({ plan, next, index, children }: { plan: ChapterPlan; next?: ChapterPlan['transition']; index: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const { OUT } = useGeometry();
  const IN = 12;
  const OUTF = 9;
  const enter = index === 0 ? 1 : ease(frame / IN);
  const leave = ease((frame - (plan.frames - OUTF)) / OUTF);
  let tx = 0;
  let scale = 1;
  let opacity = 1;
  let blurX = 0;
  let blurY = 0;
  if (plan.transition === 'whip' && enter < 1) {
    tx += (1 - enter) * OUT.w * 0.6;
    blurX += (1 - enter) * 60;
  }
  if (plan.transition === 'zoom' && enter < 1) {
    scale *= 1 + (1 - enter) * 0.45;
    blurX += (1 - enter) * 22;
    blurY += (1 - enter) * 22;
    opacity *= Math.min(1, frame / 5);
  }
  if (plan.transition === 'flash' && enter < 1) scale *= 1 + (1 - enter) * 0.06;
  if (next === 'whip' && leave > 0) {
    tx -= leave * OUT.w * 0.6;
    blurX += leave * 60;
  }
  if (next === 'zoom' && leave > 0) {
    scale *= 1 + leave * 0.9;
    opacity *= 1 - leave;
    blurX += leave * 18;
    blurY += leave * 18;
  }
  const id = `move-${index}`;
  const blurred = blurX > 0.3 || blurY > 0.3;
  const flash = plan.transition === 'flash' && index > 0 ? Math.exp(-frame / 4) : 0;
  return (
    <AbsoluteFill>
      {blurred && <BlurFilter id={id} x={blurX} y={blurY} />}
      <AbsoluteFill style={{ transform: `translateX(${tx}px) scale(${scale})`, opacity, filter: blurred ? `url(#${id})` : undefined }}>{children}</AbsoluteFill>
      {flash > 0.01 && <AbsoluteFill style={{ background: '#fff', opacity: flash }} />}
    </AbsoluteFill>
  );
}

/** A recorded chapter's headline: large, top left (top centre in a tall frame), for its first few seconds. */
function Headline({ text, frames }: { text: string; frames: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = isTall(useGeometry());
  const s = spring({ frame: frame - 6, fps, config: { damping: 16, stiffness: 140 } });
  const out = interpolate(frame, [Math.min(frames - 10, 3.4 * fps), Math.min(frames, 3.8 * fps)], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', top: tall ? 120 : 54, left: tall ? 0 : 70, right: tall ? 0 : undefined, display: 'flex', justifyContent: tall ? 'center' : 'flex-start', opacity: s * out, transform: `translateY(${(1 - s) * -30}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '16px 34px 16px 22px', borderRadius: 18, background: 'rgba(5,11,20,0.82)', border: `1px solid ${C.border}`, boxShadow: '0 20px 60px rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)' }}>
        <span style={{ width: 10, height: 52, borderRadius: 6, background: C.accent, boxShadow: `0 0 24px ${C.accent}` }} />
        <span style={{ font: `800 ${tall ? 52 : 50}px ${DISPLAY}`, letterSpacing: -1.2, color: C.ink }}>{text}</span>
      </div>
    </div>
  );
}

function Chapter({ plan, clean }: { plan: ChapterPlan; clean: boolean }) {
  return (
    <>
      {plan.kind === 'scene' ? <SceneChapter plan={plan} /> : <CaptureChapter plan={plan} clean={clean} />}
      <Sfx plan={plan} />
    </>
  );
}

function CaptureChapter({ plan, clean }: { plan: ChapterPlan; clean: boolean }) {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
  const i = Math.min(frame, plan.frames - 1) * 3;
  const [cs, cx, cy] = plan.cam.slice(i, i + 3);
  const g = useGeometry();
  const { OUT, WIN_X, WIN_Y } = g;
  // A tilted chapter is a 3D product shot: the window floats smaller, turned away and easing towards flat, and the
  // camera moves only part of the way in, so the window never fills the frame and the tilt stays visible.
  const k = plan.tilt ? 0.35 : 1;
  const s = 1 + (cs - 1) * k;
  const wide = toStage(g, g.WIDE.x, g.WIDE.y);
  const cam = toStage(g, cx, cy);
  const p = { x: wide.x + (cam.x - wide.x) * k, y: wide.y + (cam.y - wide.y) * k };
  // Shadow and corner radius ease off as the window fills the frame. A phone keeps its rounded corners and bezel.
  const filled = Math.min(1, Math.max(0, (s - 1) / 0.25));
  const phone = g.layout === 'vertical-phone';
  const tilt = plan.tilt ? plan.tilt * interpolate(frame, [0, plan.frames], [1, 0.5], { extrapolateRight: 'clamp' }) : 0;
  return (
    <AbsoluteFill style={{ opacity: plan.transition && plan.transition !== 'cut' ? 1 : fadeIn, perspective: 2600 }}>
      <AbsoluteFill style={{ transform: tilt ? `translateY(${OUT.h * 0.035}px) rotateY(${tilt}deg) rotateX(${tilt * 0.45}deg) scale(0.78)` : undefined, transformOrigin: '50% 50%' }}>
      <AbsoluteFill style={{ transform: `translate(${OUT.w / 2}px, ${OUT.h / 2}px) scale(${s}) translate(${-p.x}px, ${-p.y}px)`, transformOrigin: '0 0' }}>
        <AppWindow
          plan={plan}
          frame={frame}
          style={{
            position: 'absolute',
            left: WIN_X,
            top: WIN_Y,
            borderRadius: phone ? 44 : 14 * (1 - filled * 0.6),
            boxShadow: `0 ${40 * (1 - filled)}px ${120 * (1 - filled)}px rgba(0,0,0,0.55), ${phone ? '0 0 0 10px #0b1118, ' : ''}0 0 0 ${phone ? 11 : 1}px ${C.border}`,
          }}
        />
      </AbsoluteFill>
      </AbsoluteFill>
      {plan.headline && <Headline text={plan.headline} frames={plan.frames} />}
      <Keycaps plan={plan} frame={frame} />
      {!clean && <Captions plan={plan} frame={frame} />}
      {plan.speed && <SpeedBadge speed={plan.speed} frame={frame} />}
      {plan.number && <ChapterTitle number={plan.number} title={plan.title} frame={frame} />}
      <Narration plan={plan} />
    </AbsoluteFill>
  );
}

/**
 * The music in Studio only (renders mix it with ffmpeg): looped, dipping and fading on the same curve as the mix. The
 * browser can't measure the track's loudness, so the level assumes a track mastered near the narration's.
 */
function MusicPreview({ plan }: { plan: RenderPlan }) {
  if (!plan.music || !getRemotionEnvironment().isStudio) return null;
  const spans = narrationSpans(plan);
  const seconds = plan.frames / plan.fps;
  const level = 10 ** (((spans.length ? BED - ALONE : 0) + plan.music.volume) / 20);
  return (
    <Html5Audio
      src={staticFile(plan.music.src)}
      loop
      volume={(f) => Math.min(1, level * duckGain(spans, f / plan.fps) * fadeGain(seconds, f / plan.fps))}
    />
  );
}

export function CutVideo({ plan, clean = false }: CutProps) {
  if (!plan) return null;
  return (
    <BrandContext.Provider value={plan.brand}>
    <GeometryContext.Provider value={geometryFor(plan.layout)}>
    <AbsoluteFill style={{ ...themeVars(plan.brand.accent), background: C.bg0 }}>
      <Background />
      <BeatGlow bpm={plan.tempo?.bpm} show={!!plan.tempo || plan.style === 'launch'} />
      <MusicPreview plan={plan} />
      <Series>
        {plan.chapters.map((c, i) => (
          <Series.Sequence key={i} durationInFrames={c.frames}>
            <Moving plan={c} next={plan.chapters[i + 1]?.transition} index={i}>
              <Chapter plan={c} clean={clean} />
            </Moving>
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
    </GeometryContext.Provider>
    </BrandContext.Provider>
  );
}

