import { AbsoluteFill, interpolateColors } from 'remotion';
import { C, inOut, into, mix, out, p, rnd } from '../lib';
import { cells, END_SCALE } from '../wall';
import { Words } from './Words';

const DROP = 480;
const FOCUS = 720;
const MERGE = 840;
/** From here the 64 squares have closed up and are drawn as one. */
const SOLID = 914;
const S = 30;
const STEP = 36;
const BASE = 900;
const COL_W = 4 * STEP;
const COL_GAP = 104;
const HERO = 2;
const counts = [41, 17, 64, 24, 32, 11];
const left = (1920 - (6 * COL_W + 5 * COL_GAP)) / 2;
const colX = (k) => left + k * (COL_W + COL_GAP);

/** Shuffled so each column draws its squares from all over the screen. */
const order = cells.map((c) => c.i).sort((a, b) => rnd(a + 900) - rnd(b + 900));
const marks = [];
counts.forEach((n, k) => {
  for (let j = 0; j < n; j++) {
    const c = cells[order[marks.length]];
    marks.push({
      i: c.i, k, j,
      x0: 960 + c.x * END_SCALE,
      y0: 540 + c.y * END_SCALE,
      w0: c.phrase.length * 14.5,
      tx: colX(k) + (j % 4) * STEP + S / 2,
      ty: BASE - Math.floor(j / 4) * STEP - S / 2,
    });
  }
});

/** Slow orbit the marks drift in while the question is on screen. */
function drift(m, f) {
  const a0 = Math.atan2(m.y0 - 540, m.x0 - 960);
  const r = 430 + rnd(m.i + 7) * 620;
  const a = a0 + (f - 330) * (0.004 + rnd(m.i + 3) * 0.005);
  return [960 + Math.cos(a) * r * 1.15, 540 + Math.sin(a) * r * 0.72];
}

function place(m, f) {
  const loose = p(f, 330 + rnd(m.i) * 26, 420 + rnd(m.i) * 26, inOut);
  const [dx, dy] = drift(m, f);
  let x = mix(m.x0, dx, loose);
  let y = mix(m.y0, dy, loose);
  let w = mix(m.w0, 16 + rnd(m.i + 5) * 16, loose);
  let h = mix(3.4, 16 + rnd(m.i + 5) * 16, loose);
  let rot = loose * (rnd(m.i + 9) * 360 + (f - 330) * (rnd(m.i + 2) - 0.5) * 4);
  let opacity = 1;

  // Sort into columns on the drop.
  const t0 = DROP - 6 + m.k * 9 + Math.floor(m.j / 4) * 3.4 + (m.j % 4) * 1.2;
  const s = p(f, t0, t0 + 44, inOut);
  if (s > 0) {
    x = mix(x, m.tx, s) + Math.sin(s * Math.PI) * (rnd(m.i + 4) - 0.5) * 260;
    y = mix(y, m.ty, s) - Math.sin(s * Math.PI) * 120;
    w = mix(w, S, s);
    h = mix(h, S, s);
    rot = mix(rot, Math.round(rot / 90) * 90, s);
  }

  // Each beat travels through the sorted columns as a small bounce.
  if (f > 600 && f < FOCUS) {
    const wave = Math.max(0, Math.sin(((f - 600) / 30) * Math.PI - m.k * 0.5));
    y -= wave * Math.floor(m.j / 4) * 1.5;
  }

  if (m.k !== HERO) {
    const t = FOCUS + Math.abs(m.k - HERO) * 5 + rnd(m.i + 1) * 22;
    const d = p(f, t, t + 46, into);
    y += d * 900;
    x += d * (rnd(m.i + 8) - 0.5) * 240;
    rot += d * 200 * (rnd(m.i + 6) - 0.5);
    opacity = f > t + 46 ? 0 : 1;
  } else {
    // The column that matters turns into an 8 by 8 block, then a single square.
    const t = MERGE - 40 + (m.j % 8) * 2 + Math.floor(m.j / 8) * 2.5;
    const g = p(f, t, t + 40, inOut);
    const close = p(f, 892, 914, inOut);
    const step = mix(46, S, close);
    const gx = 960 + ((m.j % 8) - 3.5) * step;
    const gy = 610 + (3.5 - Math.floor(m.j / 8)) * step;
    const centre = p(f, FOCUS + 4, FOCUS + 60, inOut);
    x = mix(mix(x, m.tx - (colX(HERO) + COL_W / 2 - 3) + 960, centre), gx, g);
    y = mix(y, gy, g);
    if (f >= FOCUS) w = h = mix(mix(S, 38, g), S + 1, close);
  }
  return { x, y, w, h, rot, opacity };
}

export function Marks({ f, t }) {
  const flood = p(f, DROP, DROP + 40, inOut);
  const enter = p(f, DROP, DROP + 70, inOut);
  const settle = p(f, FOCUS, FOCUS + 50, inOut);
  const tilt = enter * (1 - settle);
  const sway = (f - 600) / 120;
  const green = p(f, FOCUS + 24, FOCUS + 60, inOut);
  const spin = p(f, 886, 928, inOut);
  const grow = p(f, 926, 958, into);

  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <AbsoluteFill style={{ background: C.paper, clipPath: `circle(${flood * 1150}px at 50% 50%)` }} />

      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Words f={f} from={366} to={466} color={C.paper} size={120} weight={400}>{t.turn[0]}</Words>
        <Words f={f} from={398} to={466} color={C.paper} size={210}>{t.turn[1]}</Words>
      </AbsoluteFill>

      <AbsoluteFill style={{ perspective: 1900 }}>
        <AbsoluteFill
          style={{
            transformOrigin: '50% 62%',
            transform: `rotateX(${tilt * 16}deg) rotateY(${tilt * (-15 + sway * 11)}deg) scale(${1 + tilt * 0.02}) rotate(${spin * 90}deg)`,
          }}
        >
          {f >= SOLID && (
            <div
              style={{
                position: 'absolute', left: 840, top: mix(610, 540, grow) - 120, width: 240, height: 240,
                background: C.brand, transform: `scale(${mix(1, 8.4, grow)})`,
              }}
            />
          )}
          {f < SOLID && marks.map((m) => {
            const q = place(m, f);
            if (!q.opacity) return null;
            const hero = m.k === HERO ? green : 0;
            return (
              <div
                key={m.i}
                style={{
                  position: 'absolute', left: 0, top: 0, width: q.w, height: q.h,
                  background: interpolateColors(hero, [0, 1], [C.bright, C.brand]),
                  transform: `translate(${q.x - q.w / 2}px, ${q.y - q.h / 2}px) rotate(${q.rot}deg)`,
                }}
              />
            );
          })}
          {t.causes.map((label, k) => {
            const a = p(f, 560 + k * 7, 590 + k * 7, out) * (1 - p(f, FOCUS - 4, FOCUS + 14, into));
            return (
              <div
                key={label}
                style={{
                  position: 'absolute', left: colX(k) - 60, width: COL_W + 114, top: BASE + 22,
                  textAlign: 'center', fontFamily: 'Launch Sans', fontWeight: 500, fontSize: 27,
                  color: k === HERO ? C.ink : C.ink2, opacity: a, transform: `translateY(${(1 - a) * 18}px)`,
                }}
              >
                {label}
              </div>
            );
          })}
        </AbsoluteFill>
      </AbsoluteFill>

      <div style={{ position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', justifyContent: 'center' }}>
        <Words f={f} from={540} to={704} size={140}>{t.pattern}</Words>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 96, display: 'flex', justifyContent: 'center' }}>
        <Words f={f} from={790} to={915} size={140}>{t.focus}</Words>
      </div>
    </AbsoluteFill>
  );
}
