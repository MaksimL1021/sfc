import type { ReactNode } from 'react';

/**
 * Тематический line-art под каждый номер ЕГЭ (viewBox 60×60, stroke=currentColor).
 * Рисуется в правом нижнем углу карточки сетки «Номера». Узор стабилен по номеру:
 * граф — №1, диаграмма логики — №2, лента Тьюринга — №12, игровое дерево — №19–21 и т.д.
 * Простой геометричный набор в стиле сайта (тонкие линии, зелёный акцент, без заливок,
 * кроме точек-акцентов). Ключ — id карточки (буквальный, «19-21» это одна карточка).
 */

/** Прямоугольник точек 4×3 для №25 (делители = прямоугольник из единиц). */
const DOTS_25: ReactNode = [18, 30, 42].flatMap((y, yi) =>
  [15, 27, 39, 51].map((x, xi) => (
    <circle key={`d${yi}-${xi}`} cx={x} cy={y} r={2.4} fill="currentColor" stroke="none" />
  )),
);

const SHAPES: Record<string, ReactNode> = {
  '1': (
    <>
      <circle cx={14} cy={16} r={4} />
      <circle cx={45} cy={14} r={4} />
      <circle cx={24} cy={45} r={4} />
      <circle cx={47} cy={43} r={4} />
      <path d="M18 17l23-2M17 19l6 22M45 18l2 21M28 44l15-2" />
    </>
  ),
  '2': (
    <>
      <circle cx={24} cy={30} r={14} />
      <circle cx={38} cy={30} r={14} />
    </>
  ),
  '3': (
    <>
      <ellipse cx={30} cy={15} rx={16} ry={6} />
      <path d="M14 15v30c0 3.3 7.2 6 16 6s16-2.7 16-6V15" />
      <path d="M14 30c0 3.3 7.2 6 16 6s16-2.7 16-6" />
    </>
  ),
  '4': (
    <>
      <circle cx={30} cy={12} r={3} />
      <circle cx={18} cy={33} r={3} />
      <circle cx={42} cy={33} r={3} />
      <circle cx={11} cy={50} r={2.5} />
      <circle cx={25} cy={50} r={2.5} />
      <path d="M28 14l-8 17M32 14l8 17M16 35l-4 13M20 35l4 13" />
    </>
  ),
  '5': (
    <>
      <circle cx={12} cy={47} r={2.5} />
      <path d="M12 47h11V34h12V21h11" />
      <path d="M41 16l6 5-6 5" />
    </>
  ),
  '6': (
    <>
      <path d="M45 22a16 16 0 1 0 4 12" />
      <path d="M45 12v11H34" />
    </>
  ),
  '7': (
    <>
      <rect x={10} y={11} width={18} height={18} />
      <path d="M19 11v18M10 20h18" />
      <path d="M8 45c3-8 6 8 9 0s6 8 9 0 6 8 9 0 6 8 9 0" />
    </>
  ),
  '8': (
    <>
      <circle cx={13} cy={30} r={3} />
      <circle cx={46} cy={14} r={3} />
      <circle cx={47} cy={30} r={3} />
      <circle cx={46} cy={46} r={3} />
      <path d="M16 29l27-14M16 30h28M16 31l27 14" />
    </>
  ),
  '9': (
    <>
      <rect x={10} y={12} width={40} height={36} />
      <path d="M10 24h40M10 36h40M23 12v36M37 12v36" />
      <rect x={23} y={24} width={14} height={12} fill="currentColor" stroke="none" opacity={0.15} />
    </>
  ),
  '10': (
    <>
      <path d="M12 16h30M12 24h30M12 32h18" />
      <circle cx={35} cy={38} r={8} />
      <path d="M41 44l7 7" />
    </>
  ),
  '11': (
    <>
      <path d="M10 48h40M10 48V12" />
      <path d="M12 46C22 46 28 22 47 15" />
    </>
  ),
  '12': (
    <>
      <rect x={8} y={22} width={44} height={14} />
      <path d="M20 22v14M32 22v14M44 22v14" />
      <path d="M26 48l4-8 4 8" />
    </>
  ),
  '13': (
    <>
      <circle cx={30} cy={30} r={5} />
      <circle cx={13} cy={14} r={3.5} />
      <circle cx={47} cy={14} r={3.5} />
      <circle cx={13} cy={46} r={3.5} />
      <circle cx={47} cy={46} r={3.5} />
      <path d="M27 27l-11-10M33 27l11-10M27 33l-11 10M33 33l11 10" />
    </>
  ),
  '14': (
    <>
      <path d="M12 18h36M12 30h36M12 42h36" />
      <circle cx={22} cy={18} r={3} fill="currentColor" stroke="none" />
      <circle cx={34} cy={18} r={3} fill="currentColor" stroke="none" />
      <circle cx={28} cy={30} r={3} fill="currentColor" stroke="none" />
      <circle cx={40} cy={42} r={3} fill="currentColor" stroke="none" />
    </>
  ),
  '15': (
    <>
      <path d="M8 30h44" />
      <path d="M14 26v8M26 26v8M38 26v8M48 26v8" />
      <path d="M26 30h12" strokeWidth={4} />
    </>
  ),
  '16': (
    <>
      <rect x={9} y={9} width={42} height={42} />
      <rect x={19} y={19} width={22} height={22} />
      <rect x={27} y={27} width={6} height={6} />
    </>
  ),
  '17': (
    <>
      <path d="M8 48h44" />
      <path d="M14 48V38M23 48V31M32 48V23M41 48V15" strokeWidth={4} />
    </>
  ),
  '18': (
    <>
      <rect x={12} y={12} width={36} height={36} />
      <path d="M12 24h36M12 36h36M24 12v36M36 12v36" />
      <path d="M14 46h10V34h12V22h10" strokeWidth={2.4} />
    </>
  ),
  '19-21': (
    <>
      <circle cx={30} cy={11} r={3} />
      <circle cx={18} cy={31} r={3} />
      <circle cx={42} cy={31} r={3} />
      <path d="M28 13l-8 16M32 13l8 16" />
      <path d="M12 50l5-16M24 50l-4-16M36 50l4-16M48 50l-5-16" />
      <circle cx={12} cy={50} r={2.4} />
      <circle cx={24} cy={50} r={2.4} />
      <circle cx={36} cy={50} r={2.4} />
      <circle cx={48} cy={50} r={2.4} />
    </>
  ),
  '22': (
    <>
      <path d="M10 18h34M10 30h34M10 42h34" />
      <path d="M40 14l5 4-5 4M40 26l5 4-5 4M40 38l5 4-5 4" />
    </>
  ),
  '23': (
    <>
      <circle cx={14} cy={46} r={2} />
      <circle cx={30} cy={46} r={2} />
      <circle cx={46} cy={46} r={2} />
      <circle cx={14} cy={30} r={2} />
      <circle cx={30} cy={30} r={2} />
      <circle cx={46} cy={30} r={2} />
      <circle cx={14} cy={14} r={2} />
      <circle cx={30} cy={14} r={2} />
      <circle cx={46} cy={14} r={2} />
      <path d="M14 46h16v-16h16v-16" strokeWidth={2.2} />
    </>
  ),
  '24': (
    <>
      <rect x={8} y={22} width={14} height={16} />
      <rect x={23} y={22} width={14} height={16} />
      <rect x={38} y={22} width={14} height={16} />
      <path d="M12 29h6M12 33h4M28 29h4M28 33h6M43 29h4M43 33h3" />
    </>
  ),
  '25': DOTS_25,
  '26': (
    <>
      <rect x={12} y={14} width={36} height={9} />
      <rect x={12} y={26} width={36} height={9} />
      <rect x={12} y={38} width={36} height={9} />
    </>
  ),
  '27': (
    <>
      <path d="M10 48h44" />
      <polyline points="12,40 22,27 32,33 42,17 50,23" />
      <circle cx={12} cy={40} r={1.8} fill="currentColor" stroke="none" />
      <circle cx={22} cy={27} r={1.8} fill="currentColor" stroke="none" />
      <circle cx={32} cy={33} r={1.8} fill="currentColor" stroke="none" />
      <circle cx={42} cy={17} r={1.8} fill="currentColor" stroke="none" />
      <circle cx={50} cy={23} r={1.8} fill="currentColor" stroke="none" />
    </>
  ),
};

export function NumberArt({ id, className }: { id: string; className?: string }) {
  const shape = SHAPES[id];
  if (!shape) return null;
  return (
    <svg
      className={className}
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape}
    </svg>
  );
}
