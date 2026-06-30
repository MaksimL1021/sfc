/**
 * Decorative geometric "dither" motif for a course card — a direct port of the
 * design mockup's generator (genpat.py). Each course has one of five fixed
 * shapes (A–E); within a shape, dot size grows toward the dense core and a hash
 * dither thins/fades the edges. Fully deterministic (no RNG) so SSR and client
 * render identically.
 */
import type { CoursePattern } from '@/lib/courses';

const GREEN = '#2F5A43';
const COLS = 18;
const ROWS = 13;
const STEP = 11;
const BASE = 7;

/** Deterministic [0,1) hash, matching the mockup's GLSL-style fract(sin) noise. */
function dither(i: number, j: number, salt: number): number {
  const v = Math.sin(i * 127.1 + j * 311.7 + salt * 53.3) * 43758.5453;
  return v - Math.floor(v);
}

/** Signed "inside-ness" of cell (u,w) for a given shape; >0 means draw. */
function field(p: CoursePattern, u: number, w: number): number {
  switch (p) {
    case 'A': {
      // волна-горб: заливка под синусоидой
      const b = 0.5 + 0.3 * Math.sin((0.2 + u * 1.3) * Math.PI);
      return (w - b) / (1 - b + 1e-6);
    }
    case 'B': {
      // дуга/кольцо из нижне-правого угла
      const dx = u - 1.05;
      const dy = w - 1.05;
      const r = Math.sqrt(dx * dx + dy * dy);
      return 1 - Math.abs(r - 0.72) / 0.28;
    }
    case 'C': {
      // диагональная полоса с волнистым краем
      const t = u * 0.75 + w * 0.55;
      const center = 0.62 + 0.12 * Math.sin(u * 3.0);
      return 1 - Math.abs(t - center) / 0.3;
    }
    case 'D': {
      // восходящее «лезвие» под волнистой линией
      const b = 0.92 - 0.78 * u + 0.1 * Math.sin(u * 5.0);
      return (w - b) / (1 - b + 1e-6);
    }
    case 'E': {
      // двойная волна (две вершины) под линией
      const b = 0.52 + 0.26 * Math.sin((0.1 + u * 2.3) * Math.PI);
      return (w - b) / (1 - b + 1e-6);
    }
  }
}

/**
 * @param className when provided, drives sizing from CSS (used by the course-page
 *   hero at a larger scale); when omitted, the card's default inline sizing applies.
 */
export function CourseArt({ pattern, className }: { pattern: CoursePattern; className?: string }) {
  const salt = pattern.charCodeAt(0);
  const rects = [];
  for (let j = 0; j < ROWS; j += 1) {
    for (let i = 0; i < COLS; i += 1) {
      const u = (i + 0.5) / COLS;
      const w = (j + 0.5) / ROWS;
      const v = field(pattern, u, w);
      if (v <= 0.04) continue;
      const vv = Math.max(0, Math.min(1, v));
      if (vv < 0.32 && dither(i, j, salt) > vv / 0.32) continue;

      let size = BASE * (0.5 + 0.5 * Math.min(1, vv * 1.2));
      if (vv < 0.32) size *= 0.85;
      const x = i * STEP + (STEP - size) / 2;
      const y = j * STEP + (STEP - size) / 2;
      const faded = dither(i, j, salt + 9) < 0.14 && vv > 0.4;

      rects.push(
        <rect
          key={`${i}-${j}`}
          x={x}
          y={y}
          width={size}
          height={size}
          rx={1}
          fill={GREEN}
          fillOpacity={faded ? 0.45 : 1}
        />,
      );
    }
  }

  return (
    <svg
      viewBox={`0 0 ${COLS * STEP} ${ROWS * STEP}`}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      style={
        className
          ? undefined
          : { width: '46%', maxWidth: 185, height: 'auto', alignSelf: 'flex-end', flex: 'none' }
      }
    >
      {rects}
    </svg>
  );
}
