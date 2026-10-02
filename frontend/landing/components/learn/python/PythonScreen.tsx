'use client';

import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

import {
  PYTHON_COURSE,
  blockDoneCount,
  isBlockComplete,
  type PyBlock,
  type PySubblock,
} from '@/lib/python-course';
import { PYTHON_CONTENT } from '@/lib/python-content';
import { usePythonProgress } from '@/lib/use-python-progress';

import { PaneIcon } from '../PaneIcon';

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
 * сервис progress через usePythonProgress/useCourseProgress (namespace `python`),
 * не localStorage. Текст параграфов — из `lib/python-content.ts` (переливка
 * авторской рукописи «Питон 2.pdf», markdown, рендерится через PyMarkdown ниже);
 * глава 3 и хвост главы 9 в рукописи отсутствуют, поэтому для части id из
 * python-course.ts контента нет — на этот случай есть запасной текст.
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
  // Текст параграфа. Может отсутствовать: глава 3 и хвост главы 9 не перелиты
  // из рукописи, потому что их там нет (см. комментарий в python-course.ts).
  const article = activeInfo ? PYTHON_CONTENT[activeInfo.sub.id] : undefined;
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
        <PaneIcon filled={navOpen} className={styles.paneIcon} />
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
            {article?.dek ? <p className={styles.dek}>{article.dek}</p> : null}

            <div className={styles.body}>
              {article ? (
                <>
                  {/* «Ключевые вопросы параграфа» — из рукописи (не у каждого параграфа),
                      врезка в стиле уже существующего «Важно». */}
                  {article.keyQuestions ? (
                    <div className={styles.callout}>
                      <span className={styles.calloutTag}>Ключевые вопросы параграфа</span>
                      <ol className={styles.calloutList}>
                        {article.keyQuestions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ol>
                    </div>
                  ) : null}
                  <PyMarkdown>{article.body}</PyMarkdown>
                </>
              ) : (
                <p className={styles.p}>
                  Материалы этой темы скоро появятся: в исходной рукописи курса их ещё нет.
                </p>
              )}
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

/**
 * Моноширинная карточка одной из «сущностей» параграфа:
 *  - `code`   — КОД примера: ярлык «Код» + кнопка «Скопировать»;
 *  - `output` — ВЫВОД программы: ярлык «Вывод», тот же фрейм, что у кода, без копии;
 *  - `plain`  — просто фрейм БЕЗ ярлыка (псевдокод / синтаксический шаблон, который
 *    не запускают, — подпись сверху не нужна).
 * Четвёртая смысловая сущность, ПОЯСНЕНИЕ, — это blockquote (см. ниже).
 */
function CodeBlock({
  code,
  variant = 'code',
}: {
  code: string;
  variant?: 'code' | 'output' | 'plain';
}) {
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
  const isOutput = variant === 'output';
  const isPlain = variant === 'plain';
  return (
    <div className={`${styles.codeBlock}${isOutput ? ` ${styles.outputBlock}` : ''}`}>
      {isPlain ? null : <span className={styles.blockLabel}>{isOutput ? 'Вывод' : 'Код'}</span>}
      <pre className={styles.pre}>
        <code>{code}</code>
      </pre>
      {isOutput || isPlain ? null : (
        <button type="button" className={styles.copyBtn} onClick={copy}>
          {copied ? 'Скопировано' : 'Скопировать'}
        </button>
      )}
    </div>
  );
}

/**
 * Markdown тела параграфа: тот же стек, что у условий задач в «Номерах»
 * (react-markdown + remark-gfm + remark-math/rehype-katex для формул, см.
 * CondMarkdown в learn/numbers/TaskCondition), с рендером под дизайн-систему
 * читалки. Формулы в черновике — LaTeX в `$…$`/`$$…$$` (глава 7.6, факториал).
 * Код-блоки в источнике — тройные бэктики
 * с фейковым языком `pytxt` (простановлены сборкой python-content.ts из
 * 4-пробельных блоков черновика): нужны только затем, чтобы у блочного <code>
 * появился className и он однозначно отличался от инлайн-кода, где className
 * нет никогда. На эвристику «есть перенос строки» не полагаемся: однострочные
 * код-блоки (`variable = 5`) её ломают. `pre` поэтому просто разворачивается —
 * всю карточку строит CodeBlock.
 */
function PyMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        p: ({ children }) => <p className={styles.p}>{children}</p>,
        h2: ({ children }) => <h2 className={styles.h2}>{children}</h2>,
        h3: ({ children }) => <h3 className={styles.h3}>{children}</h3>,
        h4: ({ children }) => <h4 className={styles.h4}>{children}</h4>,
        ul: ({ children }) => <ul className={styles.list}>{children}</ul>,
        ol: ({ children }) => <ol className={styles.listOrdered}>{children}</ol>,
        table: ({ children }) => (
          <div className={styles.tableWrap}>
            <table className={styles.table}>{children}</table>
          </div>
        ),
        // Пояснение к примеру — blockquote (`> …` в черновике), оформлен тем же
        // ярлыком, что код и вывод, чтобы три сущности читались как одно целое.
        blockquote: ({ children }) => (
          <div className={styles.explain}>
            <span className={styles.blockLabel}>Пояснение</span>
            <div className={styles.explainBody}>{children}</div>
          </div>
        ),
        pre: ({ children }) => <>{children}</>,
        // Язык фейковый: `pyout` — вывод, `pyplain` — фрейм без ярлыка, иначе код.
        code: ({ className, children }) =>
          className ? (
            <CodeBlock
              code={String(children).replace(/\n$/, '')}
              variant={
                /\bpyout\b/.test(className)
                  ? 'output'
                  : /\bpyplain\b/.test(className)
                    ? 'plain'
                    : 'code'
              }
            />
          ) : (
            <code className={styles.code}>{children}</code>
          ),
      }}
    >
      {children}
    </ReactMarkdown>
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
