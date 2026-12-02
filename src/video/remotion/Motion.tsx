// Launch-style scenes: words slammed in on the beat (punch), a terminal session, a code editor typing a file, feature
// cards flying in, and one recording shown in several formats. They follow the line's words like the other scenes;
// with no narrator, the line is shown as a heading. Timing of the self-animating parts comes from ../motion.ts, which
// the planner also uses to place sound effects.
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { codeChars, spread, terminalTimeline } from '../motion';
import type { Brand, ChapterPlan } from '../plan';
import { isTall, useGeometry } from './layout';
import { C, DISPLAY, MONO } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const matches = (word: string, list: string[]) => list.some((k) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').includes(k.toLowerCase()));

/** The phrase on screen at `frame` (each beat's line is a phrase). */
const phraseAt = (plan: ChapterPlan, frame: number) => [...plan.phrases].reverse().find((p) => frame >= p.f - 2);

/** The beat's line as a heading at the top: words rise in as they land, the brand and highlights in the accent. */
export function SceneHeading({ plan, brand, size }: { plan: ChapterPlan; brand: Brand; size?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = isTall(useGeometry());
  const p = phraseAt(plan, frame);
  if (!p) return null;
  const highlight = [brand.name, ...(plan.props?.highlight ?? [])];
  return (
    <div style={{ position: 'absolute', top: tall ? 150 : 64, left: 0, right: 0, textAlign: 'center', padding: tall ? '0 60px' : '0 120px', font: `800 ${size ?? (tall ? 78 : 70)}px ${DISPLAY}`, letterSpacing: -2, lineHeight: 1.08, color: C.ink }}>
      {p.words.map((w, i) => {
        const s = spring({ frame: frame - w.f, fps, config: { damping: 18, stiffness: 180 } });
        return (
          <span key={`${p.f}-${i}`} style={{ display: 'inline-block', marginRight: '0.26em', opacity: s, transform: `translateY(${(1 - s) * 34}px)`, filter: `blur(${(1 - s) * 8}px)`, color: matches(w.w, highlight) ? C.accent : C.ink }}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
}

/**
 * The launch style's background: a fine dot grid drifting slowly, and a soft accent glow that thumps on every musical
 * beat when the cut has a tempo (and stays still when it hasn't).
 */
export function BeatGlow({ bpm, show = !!bpm, strength = 1 }: { bpm?: number; show?: boolean; strength?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!show) return null;
  const period = bpm ? (60 / bpm) * fps : 0;
  const k = bpm ? Math.exp(-((frame % period) / period) * 5) * strength : 0.15;
  // A fine dot grid drifting slowly, fading out towards the edges, under the glow.
  const drift = (frame * 0.25) % 48;
  return (
    <>
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(180,220,255,0.16) 1.5px, transparent 1.6px)',
          backgroundSize: '48px 48px',
          backgroundPosition: `${drift}px ${drift}px`,
          maskImage: 'radial-gradient(70% 70% at 50% 50%, black, transparent 85%)',
          opacity: 0.55 + 0.25 * k,
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(55% 45% at 50% 55%, ${C.accentGlow}, transparent 70%)`, opacity: 0.25 + 0.55 * k, pointerEvents: 'none' }} />
    </>
  );
}

/**
 * Words slammed in on the beat, huge and centred: each lands from larger and blurred, with a jolt; struck words get a
 * line drawn through them. Every beat's line replaces the one before, like a cut.
 */
export function PunchScene({ plan, brand }: { plan: ChapterPlan; brand: Brand }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tall = isTall(useGeometry());
  const p = phraseAt(plan, frame);
  if (!p) return null;
  const highlight = [brand.name, ...(plan.props?.highlight ?? [])];
  const strike = plan.props?.strike ?? [];
  const landed = p.words.filter((w) => w.f <= frame);
  const last = landed.at(-1);
  // A jolt on each word, settling in a few frames.
  const since = last ? frame - last.f : 99;
  const jolt = Math.exp(-since / 3) * 14;
  const drift = 1 + 0.035 * interpolate(frame, [p.f, p.to], [0, 1], clamp);
  const flash = interpolate(frame - p.f, [0, 8], [0.55, 0], clamp);
  const n = p.words.reduce((m, w) => m + w.w.length, 0);
  const size = (tall ? 150 : 176) * Math.min(1, (tall ? 16 : 22) / Math.max(n, 1)) ** 0.45;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <AbsoluteFill style={{ background: `radial-gradient(60% 50% at 50% 50%, ${C.accentGlow}, transparent 70%)`, opacity: flash * 1.6 }} />
      <div style={{ transform: `scale(${drift}) translate(${Math.sin(since * 2.1) * jolt * 0.4}px, ${Math.cos(since * 1.7) * jolt * 0.3}px)`, textAlign: 'center', padding: tall ? '0 50px' : '0 120px', font: `900 ${size}px ${DISPLAY}`, letterSpacing: -size * 0.045, lineHeight: 0.98, textTransform: 'none' }}>
        {p.words.map((w, i) => {
          const t = frame - w.f;
          if (t < 0) return null;
          const s = spring({ frame: t, fps, config: { damping: 14, stiffness: 260, mass: 0.6 } });
          const struck = matches(w.w, strike);
          const line = interpolate(t, [3, 11], [0, 1], clamp);
          const lit = matches(w.w, highlight);
          return (
            <span
              key={`${p.f}-${i}`}
              style={{
                position: 'relative',
                display: 'inline-block',
                marginRight: '0.22em',
                transform: `scale(${1.55 - 0.55 * s})`,
                filter: `blur(${Math.max(0, 1 - t / 5) * 10}px)`,
                opacity: Math.min(1, t / 3 + 0.2) * (struck ? 1 - 0.45 * line : 1),
                color: lit ? C.accent : C.ink,
                textShadow: lit ? `0 0 60px ${C.accentGlow}` : '0 10px 50px rgba(0,0,0,0.5)',
              }}
            >
              {w.w}
              {struck && <span style={{ position: 'absolute', left: '-4%', top: '52%', height: size * 0.09, width: `${108 * line}%`, background: '#ff5f57', borderRadius: 8, transform: 'rotate(-4deg)', transformOrigin: '0 50%', boxShadow: '0 0 30px rgba(255,95,87,0.6)' }} />}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

/** A dark glass window floating in 3D, settling flat as the scene goes on. */
function Floating({ plan, width, height, top, children, tilt = 10 }: { plan: ChapterPlan; width: number; height: number; top: number; children: ReactNode; tilt?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { OUT } = useGeometry();
  const enter = spring({ frame, fps, config: { damping: 20, stiffness: 90 } });
  const settle = interpolate(frame, [0, plan.frames], [1, 0.25], clamp);
  const push = interpolate(frame, [0, plan.frames], [0.95, 1.03], clamp);
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <div
        style={{
          position: 'absolute',
          left: (OUT.w - width) / 2,
          top,
          width,
          height,
          transformOrigin: '50% 40%',
          transform: `translateY(${(1 - enter) * 160}px) rotateX(${tilt * settle * 0.7 + 18 * (1 - enter)}deg) rotateY(${-tilt * settle}deg) scale(${push})`,
          opacity: enter,
        }}
      >
        <div style={{ position: 'absolute', inset: -80, background: `radial-gradient(closest-side, ${C.accentGlow}, transparent)`, filter: 'blur(30px)', opacity: 0.8 }} />
        {children}
      </div>
    </AbsoluteFill>
  );
}

function WindowChrome({ title, width, height, children }: { title?: string; width: number; height: number; children: ReactNode }) {
  return (
    <div style={{ position: 'relative', width, height, borderRadius: 20, overflow: 'hidden', background: 'rgba(8,14,26,0.94)', border: `1px solid ${C.border}`, boxShadow: '0 60px 140px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.06)' }}>
      <div style={{ height: 52, display: 'flex', alignItems: 'center', padding: '0 20px', background: 'rgba(255,255,255,0.03)', borderBottom: `1px solid ${C.border}` }}>
        {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
          <span key={c} style={{ width: 14, height: 14, borderRadius: '50%', background: c, marginRight: 10 }} />
        ))}
        <span style={{ flex: 1, textAlign: 'center', marginRight: 72, color: C.muted, font: `500 20px ${MONO}` }}>{title}</span>
      </div>
      {children}
    </div>
  );
}

const Caret = ({ on }: { on: boolean }) => <span style={{ display: 'inline-block', width: '0.6em', height: '1.1em', verticalAlign: '-0.18em', background: C.accent, opacity: on ? 0.9 : 0, marginLeft: 2 }} />;

/** A terminal session typing itself out: prompts and commands typed, results ticked off, output appearing. */
export function TerminalScene({ plan, brand }: { plan: ChapterPlan; brand: Brand }) {
  const frame = useCurrentFrame();
  const tall = isTall(useGeometry());
  const timeline = terminalTimeline(plan.props?.lines ?? [], plan.frames);
  const width = tall ? 980 : 1360;
  const height = tall ? 1180 : 700;
  const size = tall ? 30 : 31;
  const lineH = size * 1.65;
  const shown = timeline.filter((l) => frame >= l.start);
  const typing = shown.find((l) => frame < l.end);
  // Keep the newest line in view.
  const rows = Math.floor((height - 110) / lineH);
  const scroll = Math.max(0, shown.length - rows) * lineH;
  const blink = Math.floor(frame / 16) % 2 === 0;
  const heading = plan.phrases.length > 0;
  return (
    <AbsoluteFill>
      {heading && <SceneHeading plan={plan} brand={brand} />}
      <Floating plan={plan} width={width} height={height} top={tall ? 520 : heading ? 270 : 190}>
        <WindowChrome title={plan.props?.title} width={width} height={height}>
          <div style={{ padding: '28px 36px', font: `500 ${size}px ${MONO}`, lineHeight: `${lineH}px`, transform: `translateY(${-scroll}px)` }}>
            {shown.map((l, i) => {
              const chars = l.end > l.start ? Math.floor(interpolate(frame, [l.start, l.end], [0, l.text.length], clamp)) : l.text.length;
              const text = l.text.slice(0, chars);
              const pop = interpolate(frame - l.start, [0, 6], [0, 1], clamp);
              const caret = l === typing || (l === shown.at(-1) && !typing && (l.kind === 'command' || l.kind === 'prompt'));
              if (l.kind === 'prompt')
                return (
                  <div key={i} style={{ color: C.ink, fontWeight: 600 }}>
                    <span style={{ color: C.accent }}>❯ </span>
                    {text}
                    {caret && <Caret on={blink || l === typing} />}
                  </div>
                );
              if (l.kind === 'command')
                return (
                  <div key={i} style={{ color: C.ink }}>
                    <span style={{ color: C.violet }}>$ </span>
                    {text}
                    {caret && <Caret on={blink || l === typing} />}
                  </div>
                );
              if (l.kind === 'done')
                return (
                  <div key={i} style={{ color: C.ink, opacity: pop, transform: `translateX(${(1 - pop) * -14}px)` }}>
                    <span style={{ color: '#28c840', fontWeight: 800 }}>✓ </span>
                    {text}
                  </div>
                );
              return (
                <div key={i} style={{ color: C.muted, opacity: pop }}>
                  {text || ' '}
                </div>
              );
            })}
          </div>
        </WindowChrome>
      </Floating>
    </AbsoluteFill>
  );
}

const KEYWORDS = new Set(['import', 'from', 'export', 'default', 'const', 'let', 'async', 'await', 'return', 'function', 'new', 'if', 'else', 'for', 'of', 'true', 'false']);

/** A small highlighter for TypeScript-like code: comments, strings, keywords, numbers, calls and object keys. */
export function highlight(line: string): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = [];
  const re = /(\/\/.*$)|('(?:[^'\\]|\\.)*'?|"(?:[^"\\]|\\.)*"?|`(?:[^`\\]|\\.)*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)(?=\s*:)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g;
  for (const m of line.matchAll(re)) {
    const [t, comment, str, num, call, key, word] = m;
    const c = comment ? C.muted : str ? '#a5e844' : num ? '#f5a97f' : call ? C.accent : key ? '#c4b5fd' : word && KEYWORDS.has(word) ? '#ff7ab6' : C.ink;
    out.push({ t, c });
  }
  return out;
}

/** A code editor typing a file (props.lines), with line numbers, highlighting, and the caret kept in view. */
export function CodeScene({ plan, brand }: { plan: ChapterPlan; brand: Brand }) {
  const frame = useCurrentFrame();
  const tall = isTall(useGeometry());
  const source = (plan.props?.lines ?? []).join('\n');
  const shown = source.slice(0, codeChars(source.length, frame, plan.frames));
  const lines = shown.split('\n');
  const width = tall ? 1000 : 1480;
  const height = tall ? 1220 : 720;
  const size = tall ? 19 : 27;
  const lineH = size * 1.62;
  const rows = Math.floor((height - 100) / lineH);
  const scroll = Math.max(0, lines.length - rows + 1) * lineH;
  const blink = Math.floor(frame / 16) % 2 === 0 || shown.length < source.length;
  const heading = plan.phrases.length > 0;
  return (
    <AbsoluteFill>
      {heading && <SceneHeading plan={plan} brand={brand} />}
      <Floating plan={plan} width={width} height={height} top={tall ? 500 : heading ? 270 : 180} tilt={12}>
        <WindowChrome title={plan.props?.title} width={width} height={height}>
          <div style={{ display: 'flex', padding: '22px 0', font: `500 ${size}px ${MONO}`, lineHeight: `${lineH}px`, transform: `translateY(${-scroll}px)` }}>
            <div style={{ width: 70, textAlign: 'right', paddingRight: 22, color: 'rgba(138,160,180,0.45)' }}>
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <div style={{ flex: 1, whiteSpace: 'pre' }}>
              {lines.map((l, i) => (
                <div key={i}>
                  {highlight(l).map((tok, j) => (
                    <span key={j} style={{ color: tok.c }}>
                      {tok.t}
                    </span>
                  ))}
                  {i === lines.length - 1 && <Caret on={blink} />}
                </div>
              ))}
            </div>
          </div>
        </WindowChrome>
      </Floating>
    </AbsoluteFill>
  );
}

/** Feature cards flying in one after another, in 3D, then floating. */
export function CardsScene({ plan, brand }: { plan: ChapterPlan; brand: Brand }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = useGeometry();
  const tall = isTall(g);
  const cards = plan.props?.cards ?? [];
  const at = spread(cards.length, plan.frames);
  const cols = tall ? 1 : Math.min(cards.length, cards.length === 4 ? 2 : 3);
  const w = tall ? 900 : cols === 2 ? 760 : 560;
  const heading = plan.phrases.length > 0;
  return (
    <AbsoluteFill>
      {heading && <SceneHeading plan={plan} brand={brand} />}
      <AbsoluteFill style={{ perspective: 1800, alignItems: 'center', justifyContent: 'center', paddingTop: heading ? (tall ? 260 : 150) : 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${w}px)`, gap: tall ? 34 : 36 }}>
          {cards.map((c, i) => {
            const s = spring({ frame: frame - at[i], fps, config: { damping: 15, stiffness: 120 } });
            const float = Math.sin((frame - at[i]) / 40 + i) * 6 * s;
            return (
              <div
                key={c.title}
                style={{
                  opacity: Math.min(1, s * 1.4),
                  transform: `translate3d(${(1 - s) * (i % 2 ? 260 : -260)}px, ${(1 - s) * 120 + float}px, ${(1 - s) * -900}px) rotateY(${(1 - s) * (i % 2 ? -35 : 35)}deg) rotateX(${(1 - s) * 20}deg)`,
                  padding: tall ? '34px 40px' : '34px 40px',
                  minHeight: tall ? 0 : 200,
                  borderRadius: 26,
                  background: `linear-gradient(150deg, color-mix(in srgb, ${C.accent} 14%, rgba(15,30,50,0.9)), rgba(8,14,26,0.92))`,
                  border: `1px solid color-mix(in srgb, ${C.accent} 45%, transparent)`,
                  boxShadow: `0 40px 90px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.03), 0 0 60px ${C.accentGlow}`,
                }}
              >
                {c.kicker && <div style={{ font: `900 ${tall ? 64 : 60}px ${DISPLAY}`, letterSpacing: -2, color: C.accent, lineHeight: 1, marginBottom: 14 }}>{c.kicker}</div>}
                <div style={{ font: `800 ${tall ? 50 : 44}px ${DISPLAY}`, letterSpacing: -1, color: C.ink, lineHeight: 1.1 }}>{c.title}</div>
                {c.sub && <div style={{ font: `500 ${tall ? 30 : 26}px ${DISPLAY}`, color: C.muted, marginTop: 12, lineHeight: 1.3 }}>{c.sub}</div>}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/** The b-roll recording, shown in several frames at once (landscape, vertical, square), each popping in with a label. */
export function FormatsScene({ plan, brand }: { plan: ChapterPlan; brand: Brand }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = useGeometry();
  const tall = isTall(g);
  const formats = plan.props?.formats ?? [];
  const at = spread(formats.length, plan.frames, 0.08, 0.45);
  const f = Math.min(frame, plan.frames - 1);
  const src = plan.files.length ? staticFile(`${plan.dir}/${plan.files[plan.shot[f]]}`) : '';
  // The vertical frame follows the cursor across the recording, like the vertical-desktop layout.
  const cx = plan.cursor.length ? plan.cursor[f * 5] / g.VIEW.w : 0.5;
  const H = tall ? 540 : 700;
  const size = { landscape: { w: (H * 16) / 9, h: H }, vertical: { w: (H * 9) / 16, h: H }, square: { w: H, h: H } };
  const heading = plan.phrases.length > 0;
  const frameStyle = (shape: keyof typeof size, s: number): CSSProperties => ({
    position: 'relative',
    width: size[shape].w * (tall ? 0.92 : 0.9),
    height: size[shape].h * (tall ? 0.92 : 0.9),
    borderRadius: shape === 'vertical' ? 36 : 20,
    overflow: 'hidden',
    transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 80}px)`,
    opacity: s,
    boxShadow: `0 40px 100px rgba(0,0,0,0.6), 0 0 0 ${shape === 'vertical' ? 8 : 1}px ${shape === 'vertical' ? '#0b1118' : C.border}, 0 0 50px ${C.accentGlow}`,
    background: '#fff',
  });
  return (
    <AbsoluteFill>
      {heading && <SceneHeading plan={plan} brand={brand} />}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: heading ? (tall ? 240 : 140) : 0 }}>
        <div style={{ display: 'flex', flexWrap: tall ? 'wrap' : 'nowrap', justifyContent: 'center', alignItems: 'flex-end', gap: tall ? 40 : 48, maxWidth: tall ? 1000 : undefined }}>
          {formats.map((fm, i) => {
            const s = spring({ frame: frame - at[i], fps, config: { damping: 13, stiffness: 150 } });
            return (
              <div key={fm.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22 }}>
                <div style={frameStyle(fm.shape, s)}>
                  {src && <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: fm.shape === 'landscape' ? '50% 50%' : `${Math.round(cx * 100)}% 50%` }} />}
                </div>
                <div style={{ opacity: s, padding: '10px 24px', borderRadius: 999, background: C.chip, border: `2px solid ${C.accent}`, font: `800 30px ${DISPLAY}`, color: C.ink }}>{fm.label}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
