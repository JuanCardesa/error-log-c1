import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { copy } from './copy';
import { Hook } from './scenes/Hook';
import { Marks } from './scenes/Marks';
import { Review } from './scenes/Review';
import { Resolve } from './scenes/Resolve';
import { C } from './lib';

/**
 * 26 s at 60 fps and 120 BPM: one beat is 30 frames, one bar is 120.
 *    0– 330  Hook     one mistake, then the same mistake everywhere
 *  330– 960  Marks    the red strokes fall, sort themselves, one stands out
 *  960–1200  Review   that one comes back at growing intervals
 * 1200–1560  Resolve  the opening line again, right this time, then the logo
 */
export function Launch({ lang }) {
  const f = useCurrentFrame();
  const t = copy[lang];
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: 'hidden' }}>
      <Audio src={staticFile('music.wav')} />
      {f < 346 && <Hook f={f} t={t} />}
      {f >= 330 && f < 962 && <Marks f={f} t={t} />}
      {f >= 945 && f < 1204 && <Review f={f} t={t} />}
      {f >= 1200 && <Resolve f={f} t={t} />}
    </AbsoluteFill>
  );
}
