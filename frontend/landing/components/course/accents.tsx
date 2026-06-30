/**
 * ШАД-style geometric accents for the course page — clean line/dot/checkerboard
 * shapes in brand green (not the card's dither). Fully deterministic (no RNG) so
 * SSR and client render identically; decorative, so `aria-hidden`. Seeded by the
 * course pattern (A–E) for subtle per-course variation while keeping the look.
 */
import type { CoursePattern } from '@/lib/courses';

const GREEN = '#2F5A43';

function seed(pattern?: CoursePattern): number {
  return pattern ? pattern.charCodeAt(0) - 65 : 0; // A→0 … E→4
}

/**
 * Hero accent — a hill, told as a topographic map. Nested isolines (scaled
 * copies of one seeded organic shape, so they nest and never cross) read as a
 * relief; line weight and opacity ramp up toward the centre (outer rings stay
 * visible but light), so the centre reads as the summit. A student starts at the foot
 * of the hill (a node on the outer contour) and a wavy dashed trail climbs to
 * the summit — the journey "с нуля до самого верха". In the brand family via
 * rings (home HeroAccent), 1px hairlines, dotted/dashed paths (DashedRing) and
 * filled nodes (FactArts). Fully deterministic (no RNG → identical SSR/CSR);
 * terrain phases seeded by the course pattern (A–E). Decorative → aria-hidden.
 */
export function DotArc({ pattern, className }: { pattern?: CoursePattern; className?: string }) {
  const cx = 280;
  const cy = 280;
  const R = 250;
  const levels = 10;
  const s = seed(pattern);
  const p1 = 0.6 + s * 0.9;
  const p2 = 2.1 + s * 1.3;
  const p3 = 4.0 + s * 0.5;
  // One shape, shared by every level → contours are pure radial scalings of it,
  // so they always nest and never intersect. Small harmonics keep it organic.
  const shape = (th: number): number =>
    1 + 0.07 * Math.sin(3 * th + p1) + 0.045 * Math.sin(5 * th + p2) + 0.03 * Math.sin(2 * th + p3);
  const ringR = (n: number): number => R * 0.985 * (n / levels);
  const twistAt = (n: number): number => (n * 2 * Math.PI) / 180;

  const lines = [];
  for (let n = 1; n <= levels; n += 1) {
    const baseR = ringR(n);
    const tw = twistAt(n);
    let d = '';
    for (let i = 0; i <= 180; i += 1) {
      const th = (2 * Math.PI * i) / 180;
      const rr = baseR * shape(th + tw);
      d += `${i === 0 ? 'M' : 'L'}${(cx + rr * Math.cos(th)).toFixed(1)} ${(cy + rr * Math.sin(th)).toFixed(1)} `;
    }
    // Edges → centre gradient: outer rings stay clearly visible but light, with
    // contrast rising steadily inward (bolder + thicker) so the centre reads as
    // the peak.
    const t = n / levels;
    lines.push(
      <path
        key={n}
        d={`${d}Z`}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.22 + 0.74 * Math.pow(1 - t, 1.15)}
        strokeWidth={0.9 + 0.8 * (1 - t)}
      />,
    );
  }

  // Student at the foot of the hill — the upper-left "~10:30" edge of the outer
  // contour (228° in SVG coords, where 0°=3 o'clock and the y-axis points down).
  const startTh = (228 * Math.PI) / 180;
  const startR = ringR(levels) * shape(startTh + twistAt(levels));
  const sx = cx + startR * Math.cos(startTh);
  const sy = cy + startR * Math.sin(startTh);

  // Wavy dashed trail from the student up to the summit. Sine envelope (zero at
  // both ends) so it attaches cleanly to both nodes; perpendicular offset snakes
  // it left/right like switchbacks up the slope.
  const dx = cx - sx;
  const dy = cy - sy;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const amp = 28;
  const waves = 3.2;
  let trail = '';
  for (let i = 0; i <= 140; i += 1) {
    const t = i / 140;
    const off = amp * Math.sin(Math.PI * t) * Math.sin(waves * Math.PI * t);
    const x = sx + dx * t - uy * off;
    const y = sy + dy * t + ux * off;
    trail += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }

  return (
    <svg
      viewBox="0 0 560 560"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {lines}
      {/* the climb: student at the foot → summit at the centre */}
      <path
        d={trail}
        fill="none"
        stroke={GREEN}
        strokeOpacity={0.7}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeDasharray="5 7"
      />
      <circle cx={sx} cy={sy} r={5.5} fill={GREEN} />
      <circle cx={cx} cy={cy} r={5} fill={GREEN} />
    </svg>
  );
}

/** «Коротко о курсе» accent — a dotted ring with two short signal lines + end dots. */
export function DashedRing({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 360" fill="none" aria-hidden="true" className={className}>
      <circle
        cx="150"
        cy="232"
        r="112"
        fill="none"
        stroke={GREEN}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="1.5 13"
      />
      <g stroke={GREEN} strokeWidth="2" strokeLinecap="round" strokeDasharray="1.5 11">
        <line x1="16" y1="54" x2="150" y2="54" />
        <line x1="52" y1="90" x2="150" y2="90" />
      </g>
      <circle cx="150" cy="54" r="6" fill={GREEN} />
      <circle cx="150" cy="90" r="5" fill={GREEN} />
    </svg>
  );
}

/** «Как проходит» accent — a fading radial checkerboard fan (right half-disc). */
export function CheckerFan({
  pattern,
  className,
}: {
  pattern?: CoursePattern;
  className?: string;
}) {
  const s = seed(pattern);
  const cx = 26;
  const cy = 206;
  const r0 = 18;
  const R = 286;
  const rings = 7;
  const sectors = 9;
  const a0 = -Math.PI / 2;
  const a1 = Math.PI / 2;

  const point = (r: number, a: number) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  const cells = [];
  for (let i = 0; i < rings; i += 1) {
    const ra = r0 + (R - r0) * (i / rings);
    const rb = r0 + (R - r0) * ((i + 1) / rings);
    for (let j = 0; j < sectors; j += 1) {
      if ((i + j + s) % 2 !== 0) continue;
      const aa = a0 + (a1 - a0) * (j / sectors);
      const ab = a0 + (a1 - a0) * ((j + 1) / sectors);
      const d = `M${point(ra, aa)} A${ra} ${ra} 0 0 1 ${point(ra, ab)} L${point(
        rb,
        ab,
      )} A${rb} ${rb} 0 0 0 ${point(rb, aa)} Z`;
      const op = 0.88 * (1 - i / rings) + 0.08;
      cells.push(<path key={`${i}-${j}`} d={d} fill={GREEN} fillOpacity={op} />);
    }
  }

  return (
    <svg
      viewBox="0 0 320 412"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
    >
      {cells}
    </svg>
  );
}
