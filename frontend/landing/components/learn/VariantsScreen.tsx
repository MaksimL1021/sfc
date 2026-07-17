'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import {
  AUTHOR_GROUPS,
  DEFAULT_TAB,
  REAL_VARIANTS,
  SCHOOL_YEAR,
  VARIANT_TABS,
  YANDEX_VARIANTS,
  type ExternalVariant,
  type VariantTab,
} from '@/lib/variants-data';

import styles from './VariantsScreen.module.css';

/**
 * Course-interior «Варианты» — a showcase of exam variants. Spec: Confluence
 * «Под ключ · Раздел „Варианты"». Local second row = three fixed tabs, default
 * «Реальные», last-tab memory in localStorage (same pattern as грани номера).
 * Cards are 5-per-row: name + «Открыть». Only «Реальные» проваливаются внутрь
 * (our variant page has a video разбор); «Авторские»/«От Яндекса» are plain
 * outbound links (new tab). Only the current school year is shown.
 */
export function VariantsScreen({ courseId }: { courseId: string }) {
  const tabKey = `sfc:var:${courseId}:tab`;
  const [tab, setTab] = useState<VariantTab>(DEFAULT_TAB);

  useEffect(() => {
    try {
      const t = localStorage.getItem(tabKey);
      if (t && VARIANT_TABS.some((o) => o.id === t)) setTab(t as VariantTab);
    } catch {
      /* private mode — остаёмся на «Реальных» */
    }
  }, [tabKey]);

  const pick = (t: VariantTab) => {
    setTab(t);
    try {
      localStorage.setItem(tabKey, t);
    } catch {
      /* ignore */
    }
  };

  return (
    <>
      <div className={styles.local}>
        <div className={`container ${styles.localInner}`}>
          <div className={styles.tabs} role="tablist" aria-label="Категории вариантов">
            {VARIANT_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={t.id === tab}
                className={`${styles.tab}${t.id === tab ? ` ${styles.tabOn}` : ''}`}
                onClick={() => pick(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.page}>
        <div className="container">
          <div className={styles.yearHead}>Учебный год {SCHOOL_YEAR}</div>

          {tab === 'real' && (
            <div className={styles.grid}>
              {REAL_VARIANTS.map((v) => (
                <Link
                  key={v.id}
                  href={`/learn/${courseId}/variants/${v.id}`}
                  className={styles.card}
                >
                  <span className={styles.cardName}>{v.name}</span>
                  <span className={styles.open}>Открыть</span>
                </Link>
              ))}
            </div>
          )}

          {tab === 'author' && (
            <div className={styles.groups}>
              {AUTHOR_GROUPS.map((g) => (
                <section key={g.author} className={styles.group}>
                  <h2 className={styles.groupTitle}>{g.author}</h2>
                  <div className={styles.grid}>
                    {g.variants.map((v) => (
                      <ExternalCard key={v.name} variant={v} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {tab === 'yandex' && (
            <div className={styles.grid}>
              {YANDEX_VARIANTS.map((v) => (
                <ExternalCard key={v.name} variant={v} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/** Внешняя карточка: без провала, сразу ссылка на сторонний источник. */
function ExternalCard({ variant }: { variant: ExternalVariant }) {
  return (
    <a
      href={variant.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${styles.card} ${styles.cardExternal}`}
    >
      <span className={styles.cardName}>{variant.name}</span>
      <span className={styles.open}>Открыть на источнике</span>
    </a>
  );
}
