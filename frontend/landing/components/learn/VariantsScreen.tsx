'use client';

import Link from 'next/link';

import { AUTHOR_GROUPS, REAL_VARIANTS, SCHOOL_YEAR, YANDEX_VARIANTS } from '@/lib/variants-data';
import { useSolvedVariants } from '@/lib/use-solved-variants';

import styles from './VariantsScreen.module.css';

/**
 * Course-interior «Варианты» — a dense tile grid of exam variants. Spec:
 * Confluence «Под ключ · Раздел „Варианты"». Three fixed sections in order:
 * «Официальные варианты», «Варианты от Яндекса», «Авторские варианты». Only the
 * current school year is shown (no archive). Official tiles «проваливаются
 * внутрь» to our own variant page (video разбор + the variant itself); Яндекс and
 * авторские are plain outbound links straight to the variant. Авторские tiles
 * name the author above the variant. Each tile has a manual «решено» tick in its
 * corner (localStorage, see use-solved-variants) — the tick is a separate button
 * so it does not trigger the tile's own navigation.
 */
export function VariantsScreen({ courseId }: { courseId: string }) {
  const { solved, toggle } = useSolvedVariants(courseId);
  const authorCount = AUTHOR_GROUPS.reduce((n, g) => n + g.variants.length, 0);

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className={styles.year}>
          Учебный год <span className={styles.yearNum}>{SCHOOL_YEAR}</span>
        </h1>
        <p className={styles.hint}>
          <span className={styles.hintBox} aria-hidden="true" />
          Отмечай галочкой в углу то, что уже решил
        </p>

        <section className={styles.sec}>
          <div className={styles.sh}>
            <h2 className={styles.shTitle}>Официальные варианты</h2>
            <span className={styles.count}>{REAL_VARIANTS.length}</span>
          </div>
          <div className={styles.grid}>
            {REAL_VARIANTS.map((v) => (
              <Tile
                key={v.id}
                id={v.id}
                name={v.name}
                official
                href={`/learn/${courseId}/variants/${v.id}`}
                done={solved.has(v.id)}
                onToggle={toggle}
              />
            ))}
          </div>
        </section>

        <section className={styles.sec}>
          <div className={styles.sh}>
            <h2 className={styles.shTitle}>Варианты от Яндекса</h2>
            <span className={styles.count}>{YANDEX_VARIANTS.length}</span>
          </div>
          <div className={styles.grid}>
            {YANDEX_VARIANTS.map((v) => (
              <Tile
                key={v.id}
                id={v.id}
                name={v.name}
                url={v.url}
                done={solved.has(v.id)}
                onToggle={toggle}
              />
            ))}
          </div>
        </section>

        <section className={styles.sec}>
          <div className={styles.sh}>
            <h2 className={styles.shTitle}>Авторские варианты</h2>
            <span className={styles.count}>{authorCount}</span>
          </div>
          <div className={styles.grid}>
            {AUTHOR_GROUPS.flatMap((g) =>
              g.variants.map((v) => (
                <Tile
                  key={v.id}
                  id={v.id}
                  src={g.author}
                  name={v.name}
                  url={v.url}
                  done={solved.has(v.id)}
                  onToggle={toggle}
                />
              )),
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

type TileProps = {
  id: string;
  name: string;
  /** Автор над названием (у авторских). */
  src?: string;
  /** Официальный: тихий зелёный фон + провал внутрь. */
  official?: boolean;
  /** Внутренний маршрут (официальные). */
  href?: string;
  /** Внешняя ссылка на сам вариант (Яндекс, авторские). */
  url?: string;
  done: boolean;
  onToggle: (id: string) => void;
};

/**
 * Один блок сетки. Кликабельное «лицо» (name + автор) ведёт к варианту, а
 * галочка «решено» — отдельная кнопка поверх угла, поэтому не срабатывает провал.
 */
function Tile({ id, name, src, official, href, url, done, onToggle }: TileProps) {
  const cls = [styles.tile, official ? styles.in : '', done ? styles.done : '']
    .filter(Boolean)
    .join(' ');

  const face = (
    <>
      {src && <span className={styles.src}>{src}</span>}
      <span className={styles.nm}>{name}</span>
    </>
  );

  return (
    <div className={cls}>
      {href ? (
        <Link href={href} className={styles.face}>
          {face}
        </Link>
      ) : (
        <a href={url} target="_blank" rel="noopener noreferrer" className={styles.face}>
          {face}
        </a>
      )}
      <button
        type="button"
        className={styles.check}
        aria-label={done ? 'Снять отметку «решено»' : 'Отметить решённым'}
        aria-pressed={done}
        onClick={() => onToggle(id)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12.5 L10 17 L19 6.5" />
        </svg>
      </button>
    </div>
  );
}
