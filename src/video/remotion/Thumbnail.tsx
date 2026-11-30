// The video's thumbnail (1280×720): a short headline on the left, a recorded screenshot cropped to the moment that
// sells the video on the right, and chips along the bottom. Headlines are big enough to read at phone size.
// Vertical videos get a 1080×1920 cover instead (ThumbnailTall): the headline on top and the screenshot below it.
import { AbsoluteFill, Img, staticFile } from 'remotion';
import type { Box } from '../../recorder/script';
import type { Brand } from '../plan';
import { Background } from './Background';
import { Mark, Name } from './Brand';
import { C, FONT, themeVars } from './theme';

/** `viewWidth`: the recording's viewport width in CSS pixels, the units `crop` is in. */
export type ThumbnailProps = { brand: Brand; shot: string; viewWidth?: number; crop: Box; lines: string[]; accentFrom: number; chips: string[] };

export const THUMB = { w: 1280, h: 720 };
export const THUMB_TALL = { w: 1080, h: 1920 };

function Shot({ shot, viewWidth, crop, width, height, radius, phone }: { shot: string; viewWidth: number; crop: Box; width: number; height: number; radius: number; phone?: boolean }) {
  const k = width / crop.width;
  return (
    <div style={{ position: 'relative', width, height, overflow: 'hidden', borderRadius: radius, border: phone ? undefined : `3px solid ${C.violet}`, boxShadow: `${phone ? '0 0 0 12px #0b1118, 0 0 0 14px rgba(255,255,255,0.12), ' : ''}0 30px 80px rgba(0,0,0,0.6)`, background: '#fff' }}>
      <Img src={staticFile(shot)} style={{ position: 'absolute', left: -crop.x * k, top: -crop.y * k, width: viewWidth * k }} />
    </div>
  );
}

function Wordmark({ brand, size }: { brand: Brand; size: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: Math.round(size * 0.26) }}>
      <Mark brand={brand} size={size} />
      <span style={{ font: `700 ${Math.round(size * 0.85)}px ${FONT}`, color: C.ink, letterSpacing: -0.5 }}>
        <Name brand={brand} />
      </span>
    </div>
  );
}

function Chips({ chips, size }: { chips: string[]; size: number }) {
  return (
    <>
      {chips.map((t) => (
        <span key={t} style={{ padding: `${Math.round(size * 0.385)}px ${Math.round(size * 0.7)}px`, borderRadius: 999, background: C.chip, border: `2px solid ${C.accent}`, font: `700 ${size}px ${FONT}`, color: C.ink }}>
          {t}
        </span>
      ))}
    </>
  );
}

/** The cover of a vertical video: brand, headline and chips over the screenshot, which fills the lower part. */
export function ThumbnailTall({ brand, shot, viewWidth = 1920, crop, lines, accentFrom, chips, phone }: ThumbnailProps & { phone?: boolean }) {
  // The screenshot fits a box under the headline, keeping the crop's shape.
  const box = { w: 900, h: 940 };
  const k = Math.min(box.w / crop.width, box.h / crop.height);
  const w = crop.width * k;
  const h = crop.height * k;
  return (
    <AbsoluteFill style={{ ...themeVars(brand.accent), background: C.bg0, overflow: 'hidden' }}>
      <Background />
      {shot && (
        <AbsoluteFill style={{ perspective: 2400 }}>
          <div style={{ position: 'absolute', left: (THUMB_TALL.w - w) / 2, top: 680 + (box.h - h) / 2, transformOrigin: '50% 0', transform: 'rotateX(6deg)' }}>
            <div style={{ position: 'absolute', inset: -60, background: `radial-gradient(closest-side, color-mix(in srgb, ${C.violet} 55%, transparent), transparent)`, filter: 'blur(24px)' }} />
            <Shot shot={shot} viewWidth={viewWidth} crop={crop} width={w} height={h} radius={phone ? 48 : 22} phone={phone} />
          </div>
        </AbsoluteFill>
      )}
      <div style={{ position: 'absolute', left: 70, top: 90 }}>
        <Wordmark brand={brand} size={62} />
      </div>
      <div style={{ position: 'absolute', left: 66, right: 66, top: 210, font: `800 104px ${FONT}`, lineHeight: 1.02, letterSpacing: -3, color: C.ink, textShadow: '0 6px 30px rgba(0,0,0,0.6)' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ color: i >= accentFrom ? C.accent : C.ink }}>
            {l}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 70, right: 70, bottom: 90, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16 }}>
        <Chips chips={chips} size={34} />
      </div>
    </AbsoluteFill>
  );
}

export function Thumbnail({ brand, shot, viewWidth = 1920, crop, lines, accentFrom, chips }: ThumbnailProps) {
  const width = 800;
  const k = width / crop.width;
  return (
    <AbsoluteFill style={{ ...themeVars(brand.accent), background: C.bg0, overflow: 'hidden' }}>
      <Background />
      {shot && (
        <AbsoluteFill style={{ perspective: 1800 }}>
          <div style={{ position: 'absolute', left: 590, top: (THUMB.h - crop.height * k) / 2 + 10, transformOrigin: '0 50%', transform: 'rotateY(14deg) rotateX(2deg)' }}>
            <div style={{ position: 'absolute', inset: -40, background: `radial-gradient(closest-side, color-mix(in srgb, ${C.violet} 55%, transparent), transparent)`, filter: 'blur(20px)' }} />
            <Shot shot={shot} viewWidth={viewWidth} crop={crop} width={width} height={crop.height * k} radius={18} />
          </div>
        </AbsoluteFill>
      )}
      <div style={{ position: 'absolute', left: 56, top: 44 }}>
        <Wordmark brand={brand} size={54} />
      </div>
      <div style={{ position: 'absolute', left: 52, top: 150, font: `800 76px ${FONT}`, lineHeight: 1.02, letterSpacing: -2, color: C.ink, textShadow: '0 6px 30px rgba(0,0,0,0.6)' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ color: i >= accentFrom ? C.accent : C.ink }}>
            {l}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 56, bottom: 44, display: 'flex', gap: 12 }}>
        <Chips chips={chips} size={26} />
      </div>
    </AbsoluteFill>
  );
}
