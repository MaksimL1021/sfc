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
      d += `${i === 0 ? 'M' : 'L'}${(cx + rr * Math.cos(th)).toFixed(1)} ${(
        cy +
        rr * Math.sin(th)
      ).toFixed(1)} `;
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

/**
 * «Коротко о курсе» accent — the ШАД «Интенсивы» left-column motif in brand green:
 * three "comet" signals up top (thin line → growing-dot cluster of varying count)
 * and, below, a broken ring built from three concentric tracks (inner thickest →
 * outer thinnest) filled in a checkerboard, with a gap on the upper-left. 1:1 with
 * the ШАД broken-ring. Deterministic (no RNG → identical SSR/CSR); decorative.
 */
export function DashedRing({ className }: { className?: string }) {
  const cx = 190;
  const cy = 382;
  const rad = (deg: number): number => (deg * Math.PI) / 180;
  const at = (r: number, deg: number): string =>
    `${(cx + r * Math.cos(rad(deg))).toFixed(1)} ${(cy + r * Math.sin(rad(deg))).toFixed(1)}`;
  const tile = (rIn: number, rOut: number, a0: number, a1: number): string =>
    `M${at(rOut, a0)} A${rOut} ${rOut} 0 0 1 ${at(rOut, a1)} L${at(
      rIn,
      a1,
    )} A${rIn} ${rIn} 0 0 0 ${at(rIn, a0)} Z`;

  // Three concentric tracks, inner thickest → outer thinnest, radially adjacent
  // (thin gap between). Present arc runs clockwise from ~11 to ~8 o'clock, leaving a
  // ~90° gap on the upper-left. (SVG y-down: 0°=right, +ve = clockwise, 270°=top.)
  const tracks: [number, number][] = [
    [150, 163], // inner — thickest
    [166, 175], // middle — medium
    [178, 184], // outer — thinnest
  ];
  const START = 242;
  const END = 515;
  const N = 12;
  const ANG_GAP = 1.5;
  const step = (END - START) / N;
  // Checkerboard fill: even columns light the inner + outer tracks (middle dark →
  // a white gap between them), odd columns light only the middle track.
  const cells: string[] = [];
  for (let c = 0; c < N; c += 1) {
    const a0 = START + c * step;
    const a1 = a0 + (step - ANG_GAP);
    for (let t = 0; t < tracks.length; t += 1) {
      if ((c + t) % 2 === 0) cells.push(tile(tracks[t][0], tracks[t][1], a0, a1));
    }
  }

  return (
    <svg
      viewBox="0 0 400 600"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMinYMin meet"
      className={className}
    >
      {/* comet signals — thin lines ending in growing-dot clusters of varying
          count (3 / 1 / 2), staggered, so the column doesn't read as one dot per line */}
      {/* line 1 — long, 3-dot cluster */}
      <line
        x1="6"
        y1="40"
        x2="232"
        y2="40"
        stroke={GREEN}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="244" cy="40" r="2.6" fill={GREEN} />
      <circle cx="256" cy="40" r="3.7" fill={GREEN} />
      <circle cx="272" cy="40" r="7" fill={GREEN} />
      {/* line 2 — short, single head */}
      <line
        x1="150"
        y1="76"
        x2="196"
        y2="76"
        stroke={GREEN}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="210" cy="76" r="6" fill={GREEN} />
      {/* line 3 — medium, 2-dot cluster */}
      <line
        x1="92"
        y1="110"
        x2="178"
        y2="110"
        stroke={GREEN}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <circle cx="190" cy="110" r="2.6" fill={GREEN} />
      <circle cx="206" cy="110" r="6" fill={GREEN} />
      {/* three-track checkerboard broken ring — the ШАД motif */}
      {cells.map((d, idx) => (
        <path key={idx} d={d} fill={GREEN} />
      ))}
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
