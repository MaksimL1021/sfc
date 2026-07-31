import styles from './KompegeBar.module.css';

/** Сам вариант решается на КЕГЭ: у нас на странице только разбор. */
const KOMPEGE_URL = 'https://kompege.ru/archive';

/** Адрес назначения подписью у стрелки: домен, а не название, иначе подпись
 *  повторяет надпись слева и ничего не добавляет. */
const KOMPEGE_HOST = 'kompege.ru';

/**
 * Длинная плашка-ссылка под видео на странице варианта: уводит на kompege, где
 * ученик и решает сам вариант. Единственное действие страницы кроме просмотра
 * разбора, поэтому плашка одна, во всю ширину и в одну строку.
 *
 * Кликабельна вся плашка (ссылка это сам блок), стрелка справа декоративная.
 */
export function KompegeBar() {
  return (
    <a
      className={styles.bar}
      href={KOMPEGE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Решать вариант на КЕГЭ, ${KOMPEGE_HOST} (откроется в новой вкладке)`}
    >
      <span className={styles.text}>Решать вариант на КЕГЭ</span>
      <span className={styles.side} aria-hidden="true">
        <span className={styles.host}>{KOMPEGE_HOST}</span>
        <span className={styles.arrow}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M5 12h13M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
    </a>
  );
}
