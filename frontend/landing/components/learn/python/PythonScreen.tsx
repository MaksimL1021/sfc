'use client';

import { useMemo, useState } from 'react';

import {
  PYTHON_COURSE,
  blockDoneCount,
  isBlockComplete,
  type PyBlock,
  type PySubblock,
} from '@/lib/python-course';
import { usePythonProgress } from '@/lib/use-python-progress';

import styles from './PythonScreen.module.css';

/** Ссылка на тему в плоском порядке курса (для активной темы и переходов). */
type SubRef = { block: PyBlock; sub: PySubblock };

/**
 * Страница «Python» внутри курса. Раскладка как в хендбуке Яндекс Образования:
 * слева большое sticky-«Содержание» (двухуровневая навигация блок → подблок),
 * справа область чтения выбранной темы. Ровно два уровня.
 *
 * Прогресс ученик ведёт сам: круглая отметка справа от подблока — тумблер
 * «пройдено» (плюс кнопка «Параграф прочитан» под текстом справа). Счётчик блока
 * «Пройдено X/Y» и его «пройден целиком» считаются автоматически. Хранилище —
 * localStorage (usePythonProgress), backend пока нет. Страниц статей ещё нет,
 * поэтому справа заглушка темы; когда статьи появятся — рендерим их сюда.
 */
export function PythonScreen({ courseId }: { courseId: string }) {
  const { ready, done, toggle } = usePythonProgress(courseId);

  // Раскрытые блоки. По умолчанию раскрыт первый (как в референсе).
  const [open, setOpen] = useState<Set<string>>(() => new Set([PYTHON_COURSE[0].id]));
  // Активная (открытая справа) тема.
  const [active, setActive] = useState<string>(PYTHON_COURSE[0].subblocks[0].id);
  // Развёрнут ли сайдбар «Содержание» (можно свернуть, как у Яндекса).
  const [navOpen, setNavOpen] = useState(true);

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Открыть тему справа (и гарантированно раскрыть её блок в сайдбаре).
  const openSub = (blockId: string, subId: string) => {
    setActive(subId);
    setOpen((prev) => (prev.has(blockId) ? prev : new Set(prev).add(blockId)));
  };

  // Плоский порядок тем — для активной темы и переходов «предыдущая/следующая».
  const flat = useMemo<SubRef[]>(
    () => PYTHON_COURSE.flatMap((block) => block.subblocks.map((sub) => ({ block, sub }))),
    [],
  );
  const activeIdx = flat.findIndex((x) => x.sub.id === active);
  const activeInfo = activeIdx >= 0 ? flat[activeIdx] : null;
  const prev = activeIdx > 0 ? flat[activeIdx - 1] : null;
  const next = activeIdx >= 0 && activeIdx < flat.length - 1 ? flat[activeIdx + 1] : null;

  const activeDone = activeInfo ? done.has(activeInfo.sub.id) : false;
  const go = (t: SubRef) => openSub(t.block.id, t.sub.id);

  return (
    <div
      className={`${styles.layout}${navOpen ? '' : ` ${styles.layoutCollapsed}`}`}
      aria-busy={!ready}
    >
      {/* ───────── Сайдбар «Содержание» ───────── */}
      {/* Панель всегда в DOM: свёрнутая она уезжает за левый край с анимацией
          (размонтирование давало резкое появление и исчезновение). Скрытие от
          скринридеров и вывод из таб-порядка делает visibility в CSS. */}
      <aside className={styles.sidebar} aria-label="Содержание курса Python">
        <div className={styles.sideHead}>
          <h2 className={styles.sideTitle}>Содержание</h2>
        </div>

        <nav className={styles.nav}>
          {PYTHON_COURSE.map((block) => (
            <BlockGroup
              key={block.id}
              block={block}
              done={done}
              expanded={open.has(block.id)}
              activeId={active}
              onToggleOpen={() => toggleOpen(block.id)}
              onOpenSub={(subId) => openSub(block.id, subId)}
              onToggleMark={toggle}
            />
          ))}
        </nav>
      </aside>

      {/* Кнопка вне панели, сразу справа от неё: при сворачивании переезжает к
          левому краю вместе с ней. Залитая колонка в иконке = панель на месте. */}
      <button
        type="button"
        className={styles.toggle}
        onClick={() => setNavOpen((v) => !v)}
        aria-label={navOpen ? 'Свернуть содержание' : 'Открыть содержание'}
        aria-expanded={navOpen}
      >
        <PaneIcon filled={navOpen} />
      </button>

      {/* ───────── Область чтения (страница урока) ───────── */}
      <section className={styles.reader}>
        {activeInfo ? (
          <article className={styles.article}>
            <p className={styles.crumbs}>
              {activeInfo.block.num}. {activeInfo.block.title}
            </p>
            <h1 className={styles.h1}>
              <span className={styles.h1num}>{activeInfo.sub.num}</span> {activeInfo.sub.title}
            </h1>

            {/* Тело урока: пока плейсхолдер, но со всеми «фреймами» как на реальной странице. */}
            <div className={styles.body}>
              <p className={styles.p}>
                Материалы этой темы скоро появятся. Так выглядит страница урока: теория, врезки,
                примеры кода и практика. Отмечай тему прочитанной внизу, чтобы видеть прогресс.
              </p>

              <div className={styles.callout}>
                <span className={styles.calloutTag}>Важно</span>
                <p>
                  Когда закрыты все темы раздела, он засчитывается целиком: кружок в «Содержании»
                  становится зелёным, а счётчик «Пройдено X/Y» обновляется.
                </p>
              </div>

              <p className={styles.p}>
                Ввод-вывод в Python держится на встроенных функциях{' '}
                <code className={styles.code}>print()</code> и{' '}
                <code className={styles.code}>input()</code>. Первый пример традиционно такой:
              </p>

              <CodeBlock code={'print("Привет, мир!")'} />
            </div>

            {/* Тумблер «прочитан» — как «Параграф не прочитан» у Яндекса, в нашем зелёном. */}
            <button
              type="button"
              className={`${styles.readSwitch}${activeDone ? ` ${styles.readSwitchOn}` : ''}`}
              onClick={() => toggle(activeInfo.sub.id)}
              role="switch"
              aria-checked={activeDone}
            >
              <span className={styles.switchTrack} aria-hidden="true">
                <span className={styles.switchKnob} />
              </span>
              <span className={styles.switchLabel}>
                {activeDone ? 'Параграф прочитан' : 'Параграф не прочитан'}
              </span>
            </button>

            {/* Переходы предыдущая/следующая тема. */}
            <nav className={styles.prevNext} aria-label="Навигация по темам">
              {prev ? (
                <NavCard dir="prev" info={prev} onGo={go} />
              ) : (
                <span className={styles.navSpacer} />
              )}
              {next ? (
                <NavCard dir="next" info={next} onGo={go} />
              ) : (
                <span className={styles.navSpacer} />
              )}
            </nav>
          </article>
        ) : null}
      </section>
    </div>
  );
}

/** Пиктограмма боковой панели (как в редакторах кода): рамка с отчёркнутой левой
 * колонкой. В открытом состоянии колонка залита — панель на месте; в свёрнутом
 * пустая. Одна иконка на обе кнопки, поэтому команда читается одинаково. */
function PaneIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg className={styles.paneIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" stroke="currentColor" strokeWidth={1.7} />
      <path d="M9.4 4.5 L9.4 19.5" stroke="currentColor" strokeWidth={1.7} />
      {filled ? (
        <path d="M4.6 5.7 L8.2 5.7 L8.2 18.3 L4.6 18.3 Z" fill="currentColor" opacity={0.2} />
      ) : null}
    </svg>
  );
}

/** Блок кода с кнопкой «Скопировать» (появляется на hover карточки). */
function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard недоступен — тихо игнорируем */
    }
  };
  return (
    <div className={styles.codeBlock}>
      <pre className={styles.pre}>
        <code>{code}</code>
      </pre>
      <button type="button" className={styles.copyBtn} onClick={copy}>
        {copied ? 'Скопировано' : 'Скопировать'}
      </button>
    </div>
  );
}

/** Карточка перехода на предыдущую/следующую тему. */
function NavCard({
  dir,
  info,
  onGo,
}: {
  dir: 'prev' | 'next';
  info: SubRef;
  onGo: (t: SubRef) => void;
}) {
  return (
    <button
      type="button"
      className={`${styles.navCard}${dir === 'next' ? ` ${styles.navNext}` : ''}`}
      onClick={() => onGo(info)}
    >
      <span className={styles.navDir}>{dir === 'prev' ? 'Предыдущая тема' : 'Следующая тема'}</span>
      <span className={styles.navTitle}>
        {info.sub.num} {info.sub.title}
      </span>
    </button>
  );
}

/** Группа сайдбара: шапка блока (номер, название, шеврон, «Пройдено X/Y») +
 * раскрывающийся список подблоков с круглой отметкой справа. */
function BlockGroup({
  block,
  done,
  expanded,
  activeId,
  onToggleOpen,
  onOpenSub,
  onToggleMark,
}: {
  block: PyBlock;
  done: Set<string>;
  expanded: boolean;
  activeId: string;
  onToggleOpen: () => void;
  onOpenSub: (subId: string) => void;
  onToggleMark: (subId: string) => void;
}) {
  const count = blockDoneCount(block, done);
  const total = block.subblocks.length;
  const complete = isBlockComplete(block, done);
  const panelId = `py-nav-${block.id}`;

  return (
    <div className={styles.group}>
      <button
        type="button"
        className={styles.groupHead}
        onClick={onToggleOpen}
        aria-expanded={expanded}
        aria-controls={panelId}
      >
        <span className={styles.groupTop}>
          <span className={styles.groupNum}>{block.num}.</span>
          <span className={styles.groupTitle}>{block.title}</span>
          <span
            className={`${styles.chevron}${expanded ? ` ${styles.chevronUp}` : ''}`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M6 9 L12 15 L18 9"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </span>
        <span className={`${styles.groupProg}${complete ? ` ${styles.groupProgDone}` : ''}`}>
          Пройдено {count}/{total}
        </span>
      </button>

      <ul id={panelId} className={styles.subs} hidden={!expanded}>
        {block.subblocks.map((sub) => {
          const checked = done.has(sub.id);
          const isActive = sub.id === activeId;
          return (
            <li key={sub.id} className={styles.subRow}>
              <button
                type="button"
                className={`${styles.subLink}${isActive ? ` ${styles.subLinkActive}` : ''}`}
                onClick={() => onOpenSub(sub.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className={styles.subNum}>{sub.num}</span>
                <span className={styles.subTitle}>{sub.title}</span>
              </button>

              <button
                type="button"
                className={`${styles.mark}${checked ? ` ${styles.markOn}` : ''}`}
                onClick={() => onToggleMark(sub.id)}
                aria-pressed={checked}
                aria-label={
                  checked
                    ? `${sub.num} ${sub.title}: снять отметку «пройдено»`
                    : `${sub.num} ${sub.title}: отметить «пройдено»`
                }
              >
                {/* Галочка «рисуется» по контуру — как на «Вариантах» и в «Номерах». */}
                <svg className={styles.markIcon} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    className={styles.markPath}
                    pathLength={1}
                    d="M6 12.5 L10 16.5 L18 7.5"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
