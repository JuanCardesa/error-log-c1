import { AbsoluteFill, interpolateColors } from 'remotion';
import { C, back, into, inOut, mix, out, p, rnd } from '../lib';
import { cells, END_SCALE } from '../wall';

const SIZE = 180;
const STRIKE = 90;
const beats = [120, 150, 180, 210];
const zooms = [1, 0.52, 0.33, 0.23, END_SCALE];
const text = 'made research';

const phraseStyle = {
  position: 'absolute',
  transform: 'translate(-50%, -50%)',
  whiteSpace: 'nowrap',
  fontFamily: 'Launch Serif',
  fontWeight: 600,
  fontSize: SIZE,
  letterSpacing: '-0.02em',
};

export function Strike({ t, color = C.bright }) {
  return (
    <div
      style={{
        position: 'absolute', left: '-4%', top: '53%', width: '108%', height: 20,
        background: color, transformOrigin: '0 50%',
        transform: `rotate(-1.6deg) scaleX(${t})`,
      }}
    />
  );
}

export function Typed({ value, f, start, step = 4 }) {
  const n = Math.max(0, Math.min(value.length, Math.floor((f - start) / step)));
  const typing = n < value.length;
  const caret = typing || Math.floor(f / 16) % 2 === 0;
  return (
    <>
      {value.slice(0, n)}
      <span
        style={{
          display: 'inline-block', width: 9, height: SIZE * 0.92, marginRight: -9,
          verticalAlign: '-0.16em', background: C.brand, opacity: caret ? 1 : 0,
        }}
      />
      <span style={{ opacity: 0 }}>{value.slice(n)}</span>
    </>
  );
}

export function Hook({ f, t }) {
  let zoom = 1;
  beats.forEach((b, i) => {
    zoom = mix(zoom, zooms[i + 1], p(f, b, b + 27, out));
  });
  const dark = p(f, 238, 246, inOut);
  const hit = f >= STRIKE ? Math.exp(-(f - STRIKE) / 7) : 0;
  const shake = hit * 16 * Math.sin(f * 2.4);
  const leave = p(f, 322, 346, into);

  return (
    <AbsoluteFill style={{ background: interpolateColors(dark, [0, 1], [C.paper, C.ink]) }}>
      <div
        style={{
          position: 'absolute', left: 960, top: 540, width: 0, height: 0,
          transform: `translate(${shake}px, ${shake * 0.5}px) scale(${zoom * (1 + hit * 0.05)})`,
        }}
      >
        {cells.map((c) => {
          const main = c.row === 0 && c.col === 0;
          const born = main ? 0 : beats[Math.min(c.ring, 4) - 1] + rnd(c.i) * 14;
          if (!main && f < born) return null;
          const pop = main ? 1 : p(f, born, born + 16, back);
          const strike = main ? p(f, STRIKE, STRIKE + 9) : p(f, born + 7, born + 17);
          return (
            <div
              key={c.i}
              style={{
                ...phraseStyle, left: c.x, top: c.y,
                transform: `translate(-50%, -50%) scale(${mix(0.6, 1, pop)})`,
              }}
            >
              <span
                style={{
                  color: interpolateColors(dark, [0, 1], [C.ink, '#8d928a']),
                  opacity: Math.min(1, pop) * mix(1, 0.32, dark) * (1 - leave),
                }}
              >
                {main && f < STRIKE ? <Typed value={text} f={f} start={10} /> : c.phrase}
              </span>
              <Strike t={strike} />
            </div>
          );
        })}
      </div>
      <Headline f={f} from={240} to={322}>{t.again}</Headline>
    </AbsoluteFill>
  );
}

function Headline({ f, from, to, children }) {
  const a = p(f, from, from + 14, out);
  const b = p(f, to, to + 20, into);
  if (!a) return null;
  return (
    <AbsoluteFill
      style={{
        alignItems: 'center', justifyContent: 'center', opacity: 1 - b,
        background: `radial-gradient(ellipse 62% 34% at 50% 50%, ${C.ink} 55%, transparent)`,
      }}
    >
      <div
        style={{
          fontFamily: 'Launch Serif', fontWeight: 600, fontSize: 168, letterSpacing: '-0.025em',
          color: C.paper, transform: `scale(${mix(1.35, 1, a) + (f - from) * 0.0004})`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
}
