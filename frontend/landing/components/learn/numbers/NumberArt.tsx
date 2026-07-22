import type { ReactNode } from 'react';

/**
 * Тематический line-art под каждый номер ЕГЭ (viewBox 60×60, stroke=currentColor).
 * Рисуется в правом нижнем углу карточки сетки «Номера». Узор стабилен по номеру:
 * граф — №1, логический элемент — №2, черепаха-исполнитель — №6, лента Тьюринга — №12,
 * глобус-сеть — №13, множество точек — №27 и т.д. Простой геометричный набор в стиле сайта
 * (тонкие линии, зелёный акцент, без заливок, кроме точек-акцентов). Ключ — id карточки
 * (буквальный, «19-21» это одна карточка).
 */

const SHAPES: Record<string, ReactNode> = {
  '1': (
    <>
      <circle cx="16" cy="18" r="3.5" />
      <circle cx="41" cy="13" r="3.5" />
      <circle cx="49" cy="35" r="3.5" />
      <circle cx="31" cy="49" r="3.5" />
      <circle cx="13" cy="39" r="3.5" />
      <path d="M19.4 17.3L37.6 13.7M42.2 16.3L47.8 31.7M46.2 37.1L33.8 46.9M27.9 47.3L16.1 40.7M13.5 35.5L15.5 21.5M19.1 19.6L45.9 33.4M40.1 16.4L31.9 45.6" />
    </>
  ),
  '2': (
    <>
      <path d="M14 16C21 23 21 37 14 44C27 44 36 39 45 30C36 21 27 16 14 16Z" />
      <path d="M9 23H17M9 37H17M45 30H52" />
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
      <rect x="19" y="7" width="22" height="9" rx="4" />
      <path d="M30 16V22" />
      <path d="M30 22l8 8-8 8-8-8z" />
      <path d="M30 38V44" />
      <rect x="19" y="44" width="22" height="9" rx="4" />
    </>
  ),
  '6': (
    <g transform="rotate(45 30 30)">
      <circle cx="30" cy="30" r="13" />
      <path d="M33.4 30L31.7 32.94L28.3 32.94L26.6 30L28.3 27.06L31.7 27.06ZM33.4 24.11L31.7 27.05L28.3 27.05L26.6 24.11L28.3 21.17L31.7 21.17ZM33.4 35.89L31.7 38.83L28.3 38.83L26.6 35.89L28.3 32.95L31.7 32.95ZM38.5 27.06L36.8 30L33.4 30L31.7 27.06L33.4 24.12L36.8 24.12ZM38.5 32.94L36.8 35.88L33.4 35.88L31.7 32.94L33.4 30L36.8 30ZM28.3 27.06L26.6 30L23.2 30L21.5 27.06L23.2 24.12L26.6 24.12ZM28.3 32.94L26.6 35.88L23.2 35.88L21.5 32.94L23.2 30L26.6 30Z" />
      <circle cx="30" cy="11" r="4" />
      <ellipse cx="17" cy="19" rx="3.4" ry="2.3" transform="rotate(-45 17 19)" />
      <ellipse cx="43" cy="19" rx="3.4" ry="2.3" transform="rotate(45 43 19)" />
      <ellipse cx="17" cy="41" rx="3.4" ry="2.3" transform="rotate(45 17 41)" />
      <ellipse cx="43" cy="41" rx="3.4" ry="2.3" transform="rotate(-45 43 41)" />
    </g>
  ),
  '7': (
    <>
      <rect x="7" y="15" width="21" height="17" rx="2" />
      <circle cx="13" cy="21" r="2" fill="currentColor" stroke="none" />
      <path d="M9 30l5-5 4 4 4-4 5 5" />
      <path d="M38 40V21l12-3v18" />
      <circle cx="35" cy="40" r="3.4" />
      <circle cx="47" cy="36" r="3.4" />
    </>
  ),
  '8': (
    <>
      <circle cx="30" cy="14" r="2" fill="currentColor" stroke="none" />
      <circle cx="24" cy="26" r="2" fill="currentColor" stroke="none" />
      <circle cx="36" cy="26" r="2" fill="currentColor" stroke="none" />
      <circle cx="18" cy="38" r="2" fill="currentColor" stroke="none" />
      <circle cx="30" cy="38" r="2" fill="currentColor" stroke="none" />
      <circle cx="42" cy="38" r="2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="50" r="2" fill="currentColor" stroke="none" />
      <circle cx="24" cy="50" r="2" fill="currentColor" stroke="none" />
      <circle cx="36" cy="50" r="2" fill="currentColor" stroke="none" />
      <circle cx="48" cy="50" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  '9': (
    <>
      <rect x="10" y="12" width="40" height="36" />
      <path d="M10 24h40M10 36h40M23 12v36M37 12v36" />
      <rect x="10" y="24" width="40" height="12" fill="currentColor" stroke="none" opacity="0.15" />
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
    <g strokeWidth="1.2">
      <rect x="12" y="12" width="16" height="16" rx="3.5" />
      <rect x="32" y="12" width="16" height="16" rx="3.5" />
      <rect x="12" y="32" width="16" height="16" rx="3.5" />
      <rect x="32" y="32" width="16" height="16" rx="3.5" />
      <circle cx="20" cy="20" r="4.5" fill="currentColor" stroke="none" />
      <circle cx="40" cy="20" r="4.5" />
      <circle cx="20" cy="40" r="4.5" />
      <circle cx="40" cy="40" r="4.5" fill="currentColor" stroke="none" />
    </g>
  ),
  '12': (
    <>
      <rect x="8" y="26" width="44" height="14" />
      <path d="M20 26v14M32 26v14M44 26v14" />
      <path d="M26 12v8M22 16l4 4 4-4" />
    </>
  ),
  '13': (
    <>
      <circle cx="30" cy="30" r="18" />
      <path d="M12 30h36M30 12v36" />
      <path d="M30 12c-10 5-10 31 0 36M30 12c10 5 10 31 0 36" />
    </>
  ),
  '14': (
    <>
      <rect x="9" y="15" width="17" height="12" rx="2" />
      <rect x="34" y="33" width="17" height="12" rx="2" />
      <path d="M26 21h6a8 8 0 0 1 8 8v2" />
      <path d="M37 28l3 3 3-3" />
      <path d="M34 39h-6a8 8 0 0 1-8-8v-2" />
      <path d="M23 34l-3-3-3 3" />
    </>
  ),
  '15': (
    <>
      <path d="M6 24H54" />
      <path d="M6 42H54" />
      <path d="M12 24h26" strokeWidth="4" />
      <path d="M22 42h26" strokeWidth="4" />
      <path d="M22 24v24M38 24v24" strokeDasharray="2 3" opacity="0.55" />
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
      <rect x="20" y="10" width="20" height="40" />
      <path d="M20 20h20M20 30h20M20 40h20" />
      <circle cx="30" cy="15" r="2" fill="currentColor" stroke="none" />
      <circle cx="30" cy="25" r="2" fill="currentColor" stroke="none" />
      <circle cx="30" cy="35" r="2" fill="currentColor" stroke="none" />
      <circle cx="30" cy="45" r="2" fill="currentColor" stroke="none" />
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
      <rect x="8" y="26" width="44" height="10" rx="2" />
      <path d="M15 26v10M22 26v10M29 26v10M36 26v10M43 26v10" opacity="0.35" />
      <path d="M25 21h-3v20h3" strokeWidth="2" />
      <path d="M39 21h3v20h-3" strokeWidth="2" />
    </>
  ),
  '25': (
    <>
      <circle cx="16" cy="20" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="28" cy="20" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="40" cy="20" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="16" cy="30" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="28" cy="30" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="40" cy="30" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="16" cy="40" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="28" cy="40" r="2.4" fill="currentColor" stroke="none" />
      <circle cx="40" cy="40" r="2.4" fill="currentColor" stroke="none" />
      <path d="M48 16v28" opacity="0.5" />
      <path d="M8 16v28" opacity="0.5" />
    </>
  ),
  '26': (
    <>
      <path d="M24 8 36 8 47 23 36 52 24 52 13 23Z" />
      <path d="M30 19V39M22 27H38" />
    </>
  ),
  '27': (
    <>
      <circle cx="14" cy="16" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="24" cy="13" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="34" cy="17" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="45" cy="14" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="18" cy="25" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="29" cy="23" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="40" cy="26" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="48" cy="22" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="13" cy="34" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="23" cy="33" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="35" cy="35" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="46" cy="34" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="19" cy="44" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="30" cy="43" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="41" cy="45" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="49" cy="42" r="1.7" fill="currentColor" stroke="none" />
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
