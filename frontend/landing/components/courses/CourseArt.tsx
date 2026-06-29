/**
 * Decorative pixel/dither motif for a course card, generated procedurally so we
 * don't ship hundreds of hand-placed rects. Density grows toward the bottom-right
 * corner; a deterministic seed keeps each course's pattern stable.
 */
const COLS = 18;
const ROWS = 13;
const CELL = 11;

function hash(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export function CourseArt({ seed = 0 }: { seed?: number }) {
  const cells = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      // probability rises toward the bottom-right corner
      const density = ((c + 1) / COLS) * 0.6 + ((r + 1) / ROWS) * 0.6;
      const noise = hash((r + 1) * 31 + (c + 1) * 7 + seed * 101);
      if (noise > density) continue;
      const faded = hash((r + 3) * 13 + (c + 5) * 17 + seed * 53) > 0.78;
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={c * CELL}
          y={r * CELL}
          width={CELL - 1}
          height={CELL - 1}
          rx={1}
          fill="#2F5A43"
          fillOpacity={faded ? 0.45 : 1}
        />,
      );
    }
  }
  return (
    <svg
      viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMax meet"
      style={{ width: '46%', maxWidth: 185, height: 'auto', alignSelf: 'flex-end', flex: 'none' }}
    >
      {cells}
    </svg>
  );
}
