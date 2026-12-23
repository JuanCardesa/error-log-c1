import { C, into, mix, out, p } from '../lib';

/** One line of type whose words rise from behind a mask, and leave upwards. */
export function Words({ f, from, to = 1e6, size = 130, color = C.ink, weight = 600, family = 'Launch Serif', gap = 5, children }) {
  return (
    <div
      style={{
        fontFamily: family, fontWeight: weight, fontSize: size, color, whiteSpace: 'nowrap',
        letterSpacing: family === 'Launch Serif' ? '-0.025em' : '0', lineHeight: 1.22,
      }}
    >
      {children.split(' ').map((w, i) => {
        const a = p(f, from + i * gap, from + i * gap + 34, out);
        const b = p(f, to + i * 2, to + i * 2 + 18, into);
        return (
          <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.08em', marginRight: '0.24em', verticalAlign: 'top' }}>
            <span style={{ display: 'inline-block', transform: `translateY(${mix(115, 0, a) - b * 120}%) rotate(${mix(5, 0, a)}deg)` }}>
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
}
