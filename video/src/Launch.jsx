import { AbsoluteFill, Audio, Img, interpolateColors, staticFile, useCurrentFrame } from 'remotion';
import { copy } from './copy';
import { C, inOut, p } from './lib';
import { Overlay } from './Overlay';
import { Stage } from './Stage';

/**
 * 26 s at 60 fps and 120 BPM: one beat is 30 frames, one bar is 120.
 *    0– 330  one mistake, then the same mistake everywhere
 *  330– 480  the red strokes come loose and orbit the question
 *  480– 914  they sort into columns; one stands out and becomes a cube
 *  914–1200  the cube is a card that comes back at growing intervals
 * 1200–1560  the opening line again, right this time, then the logo
 */
export function Launch({ lang, shutter, plate }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: 'hidden' }}>
      <Audio src={staticFile('music.wav')} />
      {plate ? <Img src={staticFile(`plate/element-${String(f).padStart(4, '0')}.jpeg`)} /> : <Plate shutter={shutter} />}
      <Overlay f={f} t={copy[lang]} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 80% at 50% 50%, transparent 55%, rgba(0,0,0,.5))' }} />
    </AbsoluteFill>
  );
}

/** Everything without words: the slow part. Rendered once to public/plate and shared by both languages. */
export function Plate({ shutter }) {
  const f = useCurrentFrame();
  // The room light goes from red to green as the story turns.
  const calm = p(f, 716, 780, inOut);
  const tint = interpolateColors(calm, [0, 1], ['#3a1210', '#0f3a2b']);
  const amount = Math.max(p(f, 90, 240), 0.25) * (f < 1200 ? 1 : p(f, 1200, 1250));
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ opacity: amount, background: `radial-gradient(ellipse 75% 70% at ${50 + Math.sin(f / 110) * 14}% ${52 + Math.cos(f / 90) * 8}%, ${tint}, transparent)` }} />
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.075) 1.4px, transparent 1.6px)', backgroundSize: '48px 48px', backgroundPosition: `0 ${-f * 0.25}px` }} />
      <Stage shutter={shutter} />
    </AbsoluteFill>
  );
}
