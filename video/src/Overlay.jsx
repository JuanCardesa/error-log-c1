import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { repo } from './copy';
import { C, back, into, inOut, mix, out, p, rnd } from './lib';
import { COLUMN_FLOOR, HERO, LOGO, STOPS, colTop, colX, project, stopAt } from './world';

/** One line whose words rise from behind a mask, and leave upwards. */
function Words({ f, from, to = 1e6, size, color = C.white, weight = 600, gap = 5, children }) {
  return (
    <div style={{ fontFamily: 'Launch Sans', fontWeight: weight, fontSize: size, color, whiteSpace: 'nowrap', letterSpacing: '-0.035em', lineHeight: 1.22 }}>
      {children.split(' ').map((w, i, all) => {
        const a = p(f, from + i * gap, from + i * gap + 34, out);
        const b = p(f, to + i * 2, to + i * 2 + 18, into);
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', padding: '0 0.05em 0.08em', margin: `0 ${i === all.length - 1 ? '-0.05em' : '0.14em'} 0 -0.05em`, verticalAlign: 'top' }}>
            <span style={{ display: 'inline-block', transform: `translateY(${mix(115, 0, a) - b * 120}%) rotate(${mix(6, 0, a)}deg)` }}>{w}</span>
          </span>
        );
      })}
    </div>
  );
}

/** Headline broken into shifted slices with split colour channels, settling after a few frames. */
function Glitch({ f, from, to, children }) {
  if (f < from || f >= to) return null;
  const t = f - from;
  const burst = Math.max(Math.exp(-t / 7), t > 44 && t < 52 ? 0.45 : 0, f > to - 12 ? (f - to + 12) / 12 : 0);
  const tick = Math.floor(f / 2);
  const slices = 9;
  const layer = (color, dx, blend) =>
    Array.from({ length: slices }, (_, i) => {
      const jump = rnd(tick * 13 + i) < burst * 1.3 ? (rnd(tick * 7 + i + 0.5) - 0.5) * 240 * burst : 0;
      return (
        <div
          key={`${color}${i}`}
          style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color, mixBlendMode: blend,
            clipPath: `inset(${(i / slices) * 100}% -20% ${100 - ((i + 1) / slices) * 100 - 0.2}% -20%)`,
            transform: `translateX(${jump + dx * (burst * 26 + 1.5)}px)`,
          }}
        >
          {children}
        </div>
      );
    });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 36% at 50% 50%, ${C.bg}f2 40%, transparent)` }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 420, height: 240, fontFamily: 'Launch Sans', fontWeight: 600, fontSize: 172, letterSpacing: '-0.04em', whiteSpace: 'nowrap', transform: `scale(${1 + t * 0.0006})` }}>
        {layer('#ff2a4a', -1, 'screen')}
        {layer('#20e0ff', 1, 'screen')}
        {layer(C.white, 0, 'normal')}
      </div>
    </AbsoluteFill>
  );
}

/** Corner brackets that lock on to the tallest column. */
function Target({ f }) {
  const a = p(f, 688, 712, out);
  const gone = p(f, 734, 746, into);
  if (!a || gone === 1) return null;
  const x = colX(HERO);
  const top = project(new THREE.Vector3(x, colTop(HERO), 0), f);
  const bottom = project(new THREE.Vector3(x, COLUMN_FLOOR, 0), f);
  const pad = mix(190, 26, a);
  const w = 130 + pad * 2;
  const h = bottom.y - top.y + pad * 2;
  const blink = f < 712 ? Math.floor(f / 3) % 2 : 1;
  const L = 40;
  return (
    <svg
      style={{ position: 'absolute', left: (top.x + bottom.x) / 2 - w / 2, top: top.y - pad, overflow: 'visible', opacity: (blink ? 1 : 0.35) * (1 - gone), filter: `drop-shadow(0 0 12px ${C.mint})` }}
      width={w} height={h} fill="none" stroke={C.mint} strokeWidth="5"
    >
      <path d={`M0 ${L}V0H${L} M${w - L} 0H${w}V${L} M${w} ${h - L}V${h}H${w - L} M${L} ${h}H0V${h - L}`} />
    </svg>
  );
}

const Top = ({ y = 78, children }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: y, display: 'flex', justifyContent: 'center' }}>{children}</div>
);

function Label({ at, color, size, weight, opacity, dy = 0, children }) {
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 300, marginLeft: -150, transform: `translate3d(${at.x}px, ${at.y + dy}px, 0)`, willChange: 'transform', textAlign: 'center', whiteSpace: 'pre-line', lineHeight: 1.12, textShadow: `0 0 14px ${C.bg}, 0 0 6px ${C.bg}`, fontFamily: 'Launch Mono', fontWeight: weight, fontSize: size, color, opacity }}>
      {children}
    </div>
  );
}

export function Overlay({ f, t }) {
  const flash = f >= 480 ? Math.exp(-(f - 480) / 5) * 0.8 : 0;
  const name = p(f, 1380, 1420, out);
  return (
    <AbsoluteFill>
      <Glitch f={f} from={240} to={330}>{t.again}</Glitch>

      {f >= 360 && f < 500 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Words f={f} from={366} to={450} size={104} weight={500}>{t.turn[0]}</Words>
          <Words f={f} from={398} to={450} size={220} color={C.mint}>{t.turn[1]}</Words>
        </AbsoluteFill>
      )}

      {f >= 530 && f < 740 && (
        <>
          <Top><Words f={f} from={540} to={704} size={132}>{t.pattern}</Words></Top>
          {t.causes.map((label, k) => {
            const a = p(f, 556 + k * 6, 582 + k * 6) * (1 - p(f, 708, 722));
            return (
              <Label key={label} at={project(new THREE.Vector3(colX(k), COLUMN_FLOOR, 2.4), f)} dy={20 + (1 - a) * 16} size={27} weight={500} color={k === HERO ? C.white : '#c3b4b0'} opacity={a}>
                {label.replace(' ', '\n')}
              </Label>
            );
          })}
          <Target f={f} />
        </>
      )}

      {f >= 770 && f < 940 && <Top><Words f={f} from={790} to={908} size={132}>{t.focus}</Words></Top>}

      {f >= 960 && f < 1200 && (
        <>
          <Top><Words f={f} from={990} to={1160} size={132}>{t.review}</Words></Top>
          {STOPS.map((s) => {
            const on = f >= s.f;
            return (
              <Label key={s.day} at={project(stopAt(s), f)} dy={34} size={36} weight={500} color={on ? C.mint : '#a9bdb4'} opacity={p(f, 965, 985) * (1 - p(f, 1160, 1176)) * (on ? 1 : 0.75)}>
                {t.day} {s.day}
              </Label>
            );
          })}
        </>
      )}

      {f >= 1376 && (
        <>
          <div style={{ position: 'absolute', left: LOGO.x + 84, top: LOGO.y - 86, height: 172, overflow: 'hidden' }}>
            <div style={{ fontFamily: 'Launch Sans', fontWeight: 600, fontSize: 130, lineHeight: '166px', letterSpacing: '-0.03em', color: C.white, whiteSpace: 'nowrap', transform: `translateX(${mix(-105, 0, name)}%)` }}>
              Error Log C1
            </div>
          </div>
          <Top y={420}><Words f={f} from={1394} size={64} weight={500} gap={3} color="#c9d6d0">{t.tagline}</Words></Top>
          <Top y={556}>
            <div
              style={{
                position: 'relative', overflow: 'hidden', background: C.mint, color: C.bg, fontFamily: 'Launch Mono', fontWeight: 500, fontSize: 38,
                padding: '24px 44px', borderRadius: 14, boxShadow: `0 0 ${50 + 40 * Math.exp(-Math.max(0, f - 1456) / 12)}px ${C.mint}66`, transform: `scale(${p(f, 1432, 1456, back)})`,
              }}
            >
              {repo}
              <div style={{ position: 'absolute', top: -20, bottom: -20, width: 90, left: `${mix(-20, 120, p(f, 1470, 1510, inOut))}%`, background: 'rgba(255,255,255,.55)', filter: 'blur(14px)', transform: 'skewX(-20deg)' }} />
            </div>
          </Top>
          <Top y={682}>
            <div style={{ fontFamily: 'Launch Sans', fontWeight: 500, fontSize: 34, color: C.white, whiteSpace: 'pre', opacity: p(f, 1452, 1482), textShadow: `0 0 18px ${C.bg}, 0 0 8px ${C.bg}` }}>{t.facts}</div>
          </Top>
        </>
      )}

      {flash > 0.01 && <AbsoluteFill style={{ background: C.white, opacity: flash }} />}
    </AbsoluteFill>
  );
}
