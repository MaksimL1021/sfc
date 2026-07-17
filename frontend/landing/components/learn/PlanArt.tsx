/**
 * PlanArt — геометрические фигуры хиро «План» (композиция «Бенто»). Отдельный
 * от MathArt словарь: заполняющая пространство кривая, спираль и двоичное дерево.
 * Все три полностью детерминированы (без RNG → одинаковый SSR/CSR), декоративны
 * (aria-hidden): данные рядом дублируются числами. Brand green, тонкие линии.
 */
import type { ReactElement } from 'react';

const G = '#2f5a43';
type Pt = [number, number];

/* ── Кривая Гильберта ──────────────────────────────────────────────
 * Заполняющая пространство кривая порядка order на сетке 2^order: один
 * непрерывный путь через каждую клетку ровно раз. Сплошная часть это
 * пройденное (ratio), точка это «ты здесь». */
function hilbertPoints(order: number, size: number): Pt[] {
  const pts: Pt[] = [];
  const rec = (
    x: number,
    y: number,
    xi: number,
    xj: number,
    yi: number,
    yj: number,
    n: number,
  ): void => {
    if (n <= 0) {
      pts.push([x + (xi + yi) / 2, y + (xj + yj) / 2]);
      return;
    }
    rec(x, y, yi / 2, yj / 2, xi / 2, xj / 2, n - 1);
    rec(x + xi / 2, y + xj / 2, xi / 2, xj / 2, yi / 2, yj / 2, n - 1);
    rec(x + xi / 2 + yi / 2, y + xj / 2 + yj / 2, xi / 2, xj / 2, yi / 2, yj / 2, n - 1);
    rec(x + xi / 2 + yi, y + xj / 2 + yj, -yi / 2, -yj / 2, -xi / 2, -xj / 2, n - 1);
  };
  rec(0, 0, size, 0, 0, size, order);
  return pts;
}

export function HilbertArt({ ratio, order = 3 }: { ratio: number; order?: number }): ReactElement {
  const p = hilbertPoints(order, 200);
  const lim = Math.max(1, Math.round(p.length * clamp01(ratio)));
  const pts = (a: number, b: number): string =>
    p
      .slice(a, b)
      .map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`)
      .join(' ');
  const head = p[lim - 1];
  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <polyline
        points={pts(lim - 1, p.length)}
        stroke={G}
        strokeOpacity={0.18}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <polyline
        points={pts(0, lim)}
        stroke={G}
        strokeOpacity={0.9}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <circle cx={head[0].toFixed(1)} cy={head[1].toFixed(1)} r={4} fill={G} />
    </svg>
  );
}

/* ── Спираль к экзамену ────────────────────────────────────────────
 * Три витка закручиваются снаружи внутрь, экзамен в центре, двенадцать
 * точек вдоль пути это двенадцать месяцев. Пройденное (elapsed)
 * волосяное, остаток сплошной. */
export function SpiralArt({ elapsed }: { elapsed: number }): ReactElement {
  const turns = 3;
  const c = 100;
  const rMax = 92;
  const rMin = 26;
  const T = turns * 2 * Math.PI;
  const months = 12;
  const pt = (t: number): Pt => {
    const r = rMin + (rMax - rMin) * (1 - t / T);
    return [c + r * Math.cos(t - Math.PI / 2), c + r * Math.sin(t - Math.PI / 2)];
  };
  const pts: Pt[] = [];
  for (let t = 0; t <= T; t += T / 700) pts.push(pt(t));
  const lim = Math.max(1, Math.round((pts.length - 1) * clamp01(elapsed)));
  const join = (a: number, b: number): string =>
    pts
      .slice(a, b)
      .map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`)
      .join(' ');
  const marks: ReactElement[] = [];
  for (let m = 0; m < months; m += 1) {
    const a = pt((m * T) / months);
    marks.push(
      <circle
        key={m}
        cx={a[0].toFixed(1)}
        cy={a[1].toFixed(1)}
        r={1.9}
        fill={G}
        fillOpacity={0.4}
      />,
    );
  }
  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      {marks}
      <polyline points={join(0, lim + 1)} stroke={G} strokeOpacity={0.17} strokeWidth={1.1} />
      <polyline points={join(lim, pts.length)} stroke={G} strokeOpacity={0.82} strokeWidth={1.7} />
      <circle cx={c} cy={c} r={2.6} fill={G} />
    </svg>
  );
}

/* ── Двоичное дерево ───────────────────────────────────────────────
 * Дерево выбора: путь до выбранного балла (pick, 0..2^depth-1) горит,
 * листья это баллы. */
export function TreeArt({ pick, depth = 2 }: { pick: number; depth?: number }): ReactElement {
  const w = 200;
  const h = 150;
  const out: ReactElement[] = [];
  let k = 0;
  const lv = (d: number): number => 16 + (d * (h - 32)) / depth;
  const rec = (d: number, x: number, span: number, onPath: boolean): void => {
    if (d === depth) {
      out.push(
        <circle
          key={k++}
          cx={x.toFixed(1)}
          cy={lv(d).toFixed(1)}
          r={onPath ? 4 : 2.4}
          fill={onPath ? G : '#fff'}
          stroke={G}
          strokeWidth={1.2}
          strokeOpacity={onPath ? 1 : 0.35}
        />,
      );
      return;
    }
    for (const [nx, bit] of [
      [x - span / 2, 0],
      [x + span / 2, 1],
    ] as const) {
      const childOn = onPath && ((pick >> (depth - d - 1)) & 1) === bit;
      out.push(
        <line
          key={k++}
          x1={x.toFixed(1)}
          y1={lv(d).toFixed(1)}
          x2={nx.toFixed(1)}
          y2={lv(d + 1).toFixed(1)}
          stroke={G}
          strokeOpacity={childOn ? 0.85 : 0.17}
          strokeWidth={childOn ? 1.7 : 0.8}
        />,
      );
      rec(d + 1, nx, span / 2, childOn);
    }
    out.push(
      <circle
        key={k++}
        cx={x.toFixed(1)}
        cy={lv(d).toFixed(1)}
        r={onPath ? 3.4 : 2}
        fill={onPath ? G : '#fff'}
        stroke={G}
        strokeWidth={1.1}
        strokeOpacity={onPath ? 1 : 0.35}
      />,
    );
  };
  rec(0, w / 2, w / 2, true);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      {out}
    </svg>
  );
}

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}
