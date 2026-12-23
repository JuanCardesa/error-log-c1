import { AbsoluteFill } from 'remotion';
import { C, back, inOut, into, mix, out, p } from '../lib';
import { Words } from './Words';

/** Landings fall on beats; the distance between them grows, like the review interval. */
const stops = [
  { f: 978, x: 0, day: 1 },
  { f: 1035, x: 620, day: 4 },
  { f: 1095, x: 1640, day: 12 },
  { f: 1155, x: 3160, day: 30 },
];
const GROUND = 900;
const W = 780;
const H = 330;

function travel(f) {
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    const start = b.f - 40;
    if (f < start) return { x: a.x, lift: 0, turns: i - 1, since: f - a.f };
    if (f < b.f) {
      const t = (f - start) / 40;
      const e = mix(t, inOut(t), 0.5);
      return { x: mix(a.x, b.x, e), lift: Math.sin(t * Math.PI) * (70 + i * 30), turns: i - 1 + inOut(t), since: -1 };
    }
  }
  const z = stops[stops.length - 1];
  return { x: z.x, lift: 0, turns: stops.length - 1, since: f - z.f };
}

function Face({ children, flip }) {
  return (
    <div
      style={{
        position: 'absolute', inset: 0, background: C.paper, borderRadius: 14, backfaceVisibility: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Launch Serif', fontWeight: 600,
        fontSize: 70, letterSpacing: '-0.02em', color: C.ink, whiteSpace: 'nowrap',
        transform: flip ? 'rotateY(180deg)' : 'none', boxShadow: '0 40px 80px rgba(0,0,0,.28)',
      }}
    >
      {children}
    </div>
  );
}

export function Review({ f, t }) {
  const now = travel(f);
  const cam = (travel(f - 5).x + travel(f + 5).x) / 2;
  const appear = p(f, 956, 980, back);
  const squash = now.since >= 0 ? Math.exp(-now.since / 6) * Math.cos(now.since * 0.5) * 0.09 : 0;
  const exit = p(f, 1172, 1202, into);
  const sx = 960 + (now.x - cam);

  return (
    <AbsoluteFill style={{ background: f < 958 ? 'transparent' : C.brand }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 76, display: 'flex', justifyContent: 'center' }}>
        <Words f={f} from={990} to={1172} size={140} color={C.paper}>{t.review}</Words>
      </div>

      <AbsoluteFill style={{ opacity: p(f, 962, 985) }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: GROUND, height: 3, background: C.mint, opacity: 0.35 }} />
        {stops.map((s) => {
          const x = 960 + s.x - cam;
          const hit = p(f, s.f, s.f + 40, out);
          const on = f >= s.f;
          return (
            <div key={s.day} style={{ position: 'absolute', left: x, top: GROUND }}>
              {on && hit < 1 && (
                <div
                  style={{
                    position: 'absolute', left: -150, top: -40, width: 300, height: 84, borderRadius: '50%',
                    border: `4px solid ${C.mint}`, opacity: 1 - hit, transform: `scale(${mix(0.2, 2.4, hit)})`,
                  }}
                />
              )}
              <div
                style={{
                  position: 'absolute', left: -13, top: -11, width: 26, height: 26,
                  background: on ? C.paper : C.brand, border: `3px solid ${C.mint}`, boxSizing: 'border-box',
                  transform: `rotate(${hit * 90}deg) scale(${on ? 1 + (1 - hit) * 0.8 : 1})`,
                }}
              />
              <div
                style={{
                  position: 'absolute', left: -150, width: 300, top: 40, textAlign: 'center', fontFamily: 'Launch Mono',
                  fontWeight: 500, fontSize: 38, color: on ? C.paper : C.mint, opacity: on ? 1 : 0.5,
                }}
              >
                {t.day} {s.day}
              </div>
            </div>
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill style={{ perspective: 1700, perspectiveOrigin: '50% 50%' }}>
        <div
          style={{
            position: 'absolute', left: sx - W / 2, top: mix(GROUND - 60 - H, 375, exit), width: W, height: H,
            transformStyle: 'preserve-3d', transformOrigin: exit > 0 ? '50% 50%' : '50% 100%',
            transform: `translateY(${-now.lift}px) scale(${appear * (1 + squash) * mix(1, 4.2, exit)}, ${appear * (1 - squash) * mix(1, 4.2, exit)}) rotateZ(${Math.sin(now.turns * Math.PI) * 5}deg) rotateY(${now.turns * 180}deg)`,
          }}
        >
          <Face>
            <span style={{ display: 'inline-block', width: 230, height: 9, background: C.bright, marginRight: 24, marginTop: 58 }} />
            <span style={{ opacity: 1 - exit }}>research</span>
          </Face>
          <Face flip>
            <span style={{ opacity: 1 - p(f, 1172, 1188) }}>
              <span style={{ color: C.brand }}>carried out</span> research
            </span>
          </Face>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
