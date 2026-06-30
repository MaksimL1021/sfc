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

/** Hero accent — an arc of size-graded dots crossed by a diagonal dash streak. */
export function DotArc({ pattern, className }: { pattern?: CoursePattern; className?: string }) {
  const s = seed(pattern);
  const cx = 300;
  const cy = 268;
  const R = 224;
  const startDeg = -26 + s * 7;
  const spanDeg = 230;
  const dotCount = 30;

  const dots = [];
  for (let i = 0; i <= dotCount; i += 1) {
    const t = i / dotCount;
    const a = ((startDeg + t * spanDeg) * Math.PI) / 180;
    const x = cx + R * Math.cos(a);
    const y = cy - R * Math.sin(a);
    const r = 2 + 5.4 * Math.sin(t * Math.PI);
    dots.push(<circle key={`a${i}`} cx={x} cy={y} r={r} fill={GREEN} />);
  }

  const dashes = [];
  const x0 = 150;
  const y0 = 432;
  const x1 = 472;
  const y1 = 150;
  const dashCount = 26;
  const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  for (let i = 0; i <= dashCount; i += 1) {
    const t = i / dashCount;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    dashes.push(
      <rect
        key={`d${i}`}
        x={x - 8}
        y={y - 2.5}
        width={16}
        height={5}
        rx={2}
        fill={GREEN}
        transform={`rotate(${angle} ${x} ${y})`}
      />,
    );
  }

  return (
    <svg
      viewBox="0 30 600 430"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMin meet"
      className={className}
    >
      {dots}
      {dashes}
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
