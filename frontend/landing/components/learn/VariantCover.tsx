import coverStyles from './info/InfoCover.module.css';

/**
 * Обложка варианта: подложка плеера на его странице.
 *
 * Шаблон и все размеры — от обложки информационного блока (`InfoCover`), поэтому
 * классы берём из её модуля: кадр 960×540 с зелёной линзой справа должен
 * совпадать буквально во всех разборах курса. Отличие только в содержании
 * текста (название варианта и подпись) и в рисунке.
 *
 * Обложка дублирует то, что написано на странице рядом, поэтому декоративна.
 */
export function VariantCover({ name, lead }: { name: string; lead: string }) {
  return (
    <div className={coverStyles.cover} aria-hidden="true">
      <span className={coverStyles.disc} />
      {/* Стопка листов: вариант это не один документ, а работа целиком. Рисунок
          стоит в той же точке, что line-art информационного блока, поэтому и
          параметры обводки те же. Задние листы приглушены прозрачностью, чтобы
          передний читался первым. */}
      <svg
        className={coverStyles.art}
        viewBox="0 0 60 60"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22 8h26v34" opacity={0.5} />
        <path d="M17 13h26v34" opacity={0.75} />
        <rect x="10" y="18" width="28" height="34" rx="2.5" />
        <path d="M17 29h14M17 36h14M17 43h8" />
      </svg>
      <div className={coverStyles.text}>
        <span className={coverStyles.title}>{name}</span>
        <span className={coverStyles.lead}>{lead}</span>
      </div>
    </div>
  );
}
