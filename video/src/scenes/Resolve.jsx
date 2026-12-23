import { AbsoluteFill, interpolateColors } from 'remotion';
import { repo } from '../copy';
import { C, back, inOut, into, mix, out, p, rnd } from '../lib';
import { Typed } from './Hook';
import { Words } from './Words';

const LINE_W = 1680;

/** The red marks from the start, scattered around the edges; a wave turns them green. */
const scattered = Array.from({ length: 90 }, (_, i) => ({
  i, x: rnd(i + 20) * 1920, y: rnd(i + 420) * 1080, s: 14 + rnd(i + 60) * 26,
})).filter((q) => Math.abs(q.x - 960) > 760 || Math.abs(q.y - 540) > 395);

function Confetti({ f }) {
  if (f < 1384) return null;
  return scattered.map((q) => {
    const a = p(f, 1386 + rnd(q.i) * 26, 1420 + rnd(q.i) * 26, back);
    const reach = Math.hypot(q.x - 960, q.y - 540) / 1100;
    const g = p(f, 1440 + reach * 26, 1452 + reach * 26, inOut);
    return (
      <div
        key={q.i}
        style={{
          position: 'absolute', left: q.x, top: q.y, width: q.s, height: q.s,
          background: interpolateColors(g, [0, 1], [C.bright, C.brand]),
          transform: `translate(-50%, ${-50 - (f - 1384) * 0.35 * (0.4 + rnd(q.i + 5))}%) rotate(${rnd(q.i + 9) * 360 + (f - 1384) * (rnd(q.i + 3) - 0.5) * 1.2}deg) scale(${a * (1 + Math.sin(g * Math.PI) * 0.7)})`,
        }}
      />
    );
  });
}

export function Resolve({ f, t }) {
  const draw = p(f, 1272, 1296, inOut);
  const gone = p(f, 1318, 1338, into);
  const pull = p(f, 1320, 1348, inOut);
  const thick = p(f, 1332, 1356, inOut);
  const turn = p(f, 1338, 1390, inOut);
  const land = p(f, 1350, 1390, inOut);
  const name = p(f, 1378, 1418, out);

  // The underline shrinks into the brand square, then takes its place beside the name.
  const size = mix(150, 92, land);
  const w = mix(LINE_W * draw, size, pull);
  const h = mix(16, size, thick);
  const x = mix(mix(960 - LINE_W / 2, 960 - size / 2, pull), 528, land);
  const y = mix(mix(650, 540 - h / 2, thick), 354, land);
  const pulse = 1 + 0.07 * Math.exp(-Math.max(0, f - 1440) / 10) * (f >= 1440 ? 1 : 0);

  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Confetti f={f} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - gone }}>
        <div style={{ fontFamily: 'Launch Serif', fontWeight: 600, fontSize: 180, letterSpacing: '-0.02em', color: C.ink, whiteSpace: 'nowrap', transform: `translateY(${-gone * 90}px)` }}>
          <Typed value="carried out research" f={f} start={1204} step={3} />
        </div>
      </AbsoluteFill>

      <div
        style={{
          position: 'absolute', left: x, top: y, width: w, height: h, background: C.brand,
          transform: `rotate(${turn * 180}deg) scale(${pulse})`,
          opacity: draw > 0 ? 1 : 0,
        }}
      />

      <div style={{ position: 'absolute', left: 660, top: 318, overflow: 'hidden', height: 170 }}>
        <div style={{ fontFamily: 'Launch Sans', fontWeight: 600, fontSize: 126, lineHeight: '164px', letterSpacing: '-0.025em', color: C.ink, whiteSpace: 'nowrap', transform: `translateX(${mix(-105, 0, name)}%)` }}>
          Error Log C1
        </div>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 540, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Words f={f} from={1392} size={72} weight={400} gap={3}>{t.tagline}</Words>
        <div style={{ height: 78 }} />
        <div
          style={{
            background: C.ink, color: C.paper, fontFamily: 'Launch Mono', fontWeight: 500, fontSize: 38, padding: '24px 42px', borderRadius: 10,
            transform: `scale(${p(f, 1432, 1456, back)})`,
          }}
        >
          {repo}
        </div>
        <div style={{ marginTop: 38, fontFamily: 'Launch Sans', fontWeight: 500, fontSize: 32, color: C.ink2, whiteSpace: 'pre', opacity: p(f, 1452, 1482) }}>
          {t.facts}
        </div>
      </div>
    </AbsoluteFill>
  );
}
