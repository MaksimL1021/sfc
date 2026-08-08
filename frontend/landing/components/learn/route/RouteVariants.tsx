'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';

import {
  routeTiers,
  scoreCaption,
  tierCount,
  allBlocks,
  isBlockDone,
  itemId,
  planProfile,
  pySubblocks,
  pyCourseId,
  type RouteBlock,
} from '@/lib/plan-data';
import { infoBlockBySlug, infoHref, type InfoBlock } from '@/lib/info-blocks';
import { getCard } from '@/lib/numbers-data';
import { usePythonProgress } from '@/lib/use-python-progress';

import styles from './RouteVariants.module.css';

/**
 * Маршрут: блоки-номера в финальном порядке, сгруппированы в тиры целевого балла.
 * Слева колонка кружков (порядковый номер), соединённых ОДНОЙ сплошной линией через
 * весь маршрут, в том числе через разделители баллов. На карточке работы в два
 * столбика (классные/домашние), каждая КР/ДЗ отдельной строкой с галочкой справа.
 * «Номер пройден» вычисляется (все КР и ДЗ отмечены) → кружок заливается зелёным.
 *
 * Навигация: шапка блока ведёт на таблицу номера (выбор грани КР/ДЗ), а текст
 * конкретной КР/ДЗ открывает её работу сразу через диплинк `?face=&block=` на
 * странице номера (см. numbers/[num]/page.tsx). Галочка справа остаётся отдельным
 * тумблером «пройдено» и по ссылкам не переходит.
 */

/** Ссылка на таблицу номера (выбор грани). */
function numberHref(courseId: string, blockId: string): string {
  return `/learn/${courseId}/numbers/${blockId}`;
}

/** Диплинк на конкретную работу грани. i-я КР/ДЗ маршрута = блок `kr-…`/`dz-…`
 * в numbers-data (makeBlocks: id `${face}-${b+1}`), поэтому 1-based индекс. */
function workHref(courseId: string, blockId: string, face: 'kr' | 'dz', index: number): string {
  return `${numberHref(courseId, blockId)}?face=${face}&block=${face}-${index + 1}`;
}

type BlockProps = {
  courseId: string;
  done: Set<string>;
  onToggle: (id: string) => void;
};

/** Цвет рубежа по сложности (под палитру сайта): серый → синий → жёлтый →
 * зелёный → оранжевый → бордовый. Цветом красится и текст рубежа, поэтому жёлтый
 * взят затемнённым (охра): чистый жёлтый на белом не читается. */
const TIER_COLOR: Record<string, string> = {
  '40': '#666666', // = --muted
  '64': '#2a5a8a',
  '72': '#8a6a00',
  '85': '#276a45',
  '93': '#9c561f',
  '100': '#7a2230',
};

export function RouteVariants({ courseId, done, onToggle }: BlockProps) {
  // Маршрут своего курса: состав номеров, Python и шкала баллов у курсов разные.
  const profile = planProfile(courseId);
  const tiers = routeTiers(profile);
  const doneCount = allBlocks(profile).reduce((a, x) => a + (isBlockDone(x, done) ? 1 : 0), 0);
  // Python-шаги маршрута читают/пишут namespace `python` напрямую (тот же контекст,
  // без лишнего запроса) — общая галочка со страницей «Python», а не свой неймспейс.
  const { done: pyDone, toggle: pyToggle } = usePythonProgress(courseId);

  // Единый спайн: линия от центра первого кружка до центра последнего, поверх/под
  // всеми тирами (значит проходит и через разделители). Считаем позиции замером,
  // чтобы линия была непрерывной при любой высоте карточек.
  const routeRef = useRef<HTMLDivElement>(null);
  const [spine, setSpine] = useState<{ top: number; height: number } | null>(null);

  useEffect(() => {
    const routeEl = routeRef.current;
    if (!routeEl) return;
    const measure = () => {
      const nodes = routeEl.querySelectorAll<HTMLElement>('[data-node]');
      if (nodes.length < 2) {
        setSpine(null);
        return;
      }
      const base = routeEl.getBoundingClientRect().top;
      const first = nodes[0].getBoundingClientRect();
      const last = nodes[nodes.length - 1].getBoundingClientRect();
      const top = first.top - base + first.height / 2;
      const bottom = last.top - base + last.height / 2;
      setSpine({ top, height: Math.max(0, bottom - top) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(routeEl);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  let seq = 0;

  return (
    <div className={styles.route} ref={routeRef}>
      {spine ? (
        <span
          className={styles.spine}
          style={{ top: spine.top, height: spine.height }}
          aria-hidden="true"
        />
      ) : null}
      {/* Вводные блоки в начале маршрута: полноценные шаги (номер + галочка) со своей
          страницей. Заголовки берём из info-blocks, а не пишем здесь. Набор зависит от
          курса (см. CourseProfile.intro): у второй части это только «Ознакомление с
          платформой», без установки ПО. */}
      {profile.intro.map((slug) => (
        <InfoCard
          key={slug}
          seq={(seq += 1)}
          courseId={courseId}
          block={infoBlockBySlug(slug)}
          done={done}
          onToggle={onToggle}
        />
      ))}
      {tiers.map((t) => {
        const reached = t.score !== null && doneCount >= tierCount(profile, t.score);
        return (
          <div
            key={t.score ?? 'route'}
            className={styles.tier}
            style={
              t.score === null
                ? undefined
                : ({ '--tier-color': TIER_COLOR[t.score] } as React.CSSProperties)
            }
          >
            {t.blocks.map((block) => {
              seq += 1;
              const blockSeq = seq;
              // Python-подблоки этого номера — отдельные шаги маршрута сразу ПОСЛЕ него
              // (свой кружок на общей линии, как «Ознакомление»/«Установка ПО»), а не
              // строки внутри карточки. Каждый занимает свой порядковый номер.
              const pySteps = (profile.python ? pySubblocks(block.id) : []).map((name, i) => {
                seq += 1;
                return { seq, name, id: pyCourseId(block.id, i) };
              });
              return (
                <Fragment key={block.id}>
                  <Row
                    seq={blockSeq}
                    courseId={courseId}
                    block={block}
                    done={done}
                    onToggle={onToggle}
                  />
                  {pySteps.map((s) => (
                    <PyStepCard
                      key={s.id}
                      seq={s.seq}
                      name={s.name}
                      id={s.id}
                      checked={pyDone.has(s.id)}
                      onToggle={pyToggle}
                    />
                  ))}
                </Fragment>
              );
            })}
            {/* Метка балла идёт ПОСЛЕ блоков тира: рубеж «выполнив эти номера, ты
                набрал столько баллов». В начале маршрута метки нет, весь маршрут
                заканчивается рубежом «Набрано 100 баллов». У курса без шкалы баллов
                (вторая часть) рубежей нет вовсе. */}
            {t.score !== null ? (
              <div className={`${styles.tierHead}${reached ? ` ${styles.tierHeadOn}` : ''}`}>
                <span className={styles.hair} aria-hidden="true" />
                <span className={styles.tierText}>
                  {scoreCaption(t.score)}
                  {reached ? <span className="sr-only"> (достигнуто)</span> : null}
                </span>
                <span className={styles.hair} aria-hidden="true" />
              </div>
            ) : null}
          </div>
        );
      })}
      {/* Прощальный блок после последнего рубежа: финальный шаг маршрута. */}
      <InfoCard
        seq={(seq += 1)}
        courseId={courseId}
        block={infoBlockBySlug('farewell')}
        done={done}
        onToggle={onToggle}
      />
    </div>
  );
}

/** Строка-блок: кружок с порядковым номером + карточка с работами в два столбика. */
function Row({
  seq,
  courseId,
  block,
  done,
  onToggle,
}: {
  seq: number;
  courseId: string;
  block: RouteBlock;
  done: Set<string>;
  onToggle: (id: string) => void;
}) {
  const card = getCard(block.id);
  const label = card?.label ?? `№${block.id}`;
  const topic = card?.topic ?? '';
  const blockDone = isBlockDone(block, done);

  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${blockDone ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.card}${blockDone ? ` ${styles.cardDone}` : ''}`}>
        {/* Шапка блока ведёт на таблицу номера (выбор грани КР/ДЗ). */}
        <Link
          href={numberHref(courseId, block.id)}
          className={styles.cardTop}
          aria-label={`Открыть номер ${label}${topic ? `: ${topic}` : ''}`}
        >
          <span className={styles.cardN}>{label}</span>
          {topic ? <span className={styles.topic}>{topic}</span> : null}
        </Link>
        <div className={styles.cols}>
          <div className={styles.col}>
            {Array.from({ length: block.kr }, (_, i) => (
              <WorkRow
                key={`kr-${i}`}
                word="Классная работа"
                face="kr"
                courseId={courseId}
                blockId={block.id}
                index={i}
                count={block.kr}
                name={block.themes[i]}
                id={itemId(block.id, 'kr', i)}
                checked={done.has(itemId(block.id, 'kr', i))}
                onToggle={onToggle}
              />
            ))}
          </div>
          <div className={styles.col}>
            {Array.from({ length: block.dz }, (_, i) => (
              <WorkRow
                key={`dz-${i}`}
                word="Домашняя работа"
                face="dz"
                courseId={courseId}
                blockId={block.id}
                index={i}
                count={block.dz}
                name={block.themes[i]}
                id={itemId(block.id, 'dz', i)}
                checked={done.has(itemId(block.id, 'dz', i))}
                onToggle={onToggle}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Строка одной работы: текст-ссылка слева (на конкретную КР/ДЗ), галочка-тумблер
 * «пройдено» справа. Если у работы есть название темы — дописываем его; иначе для
 * нескольких работ ставится порядковый номер. */
function WorkRow({
  word,
  face,
  courseId,
  blockId,
  index,
  count,
  id,
  checked,
  onToggle,
  name,
}: {
  word: string;
  face: 'kr' | 'dz';
  courseId: string;
  blockId: string;
  index: number;
  count: number;
  id: string;
  checked: boolean;
  onToggle: (id: string) => void;
  name?: string;
}) {
  const text = name ? word : count > 1 ? `${word} ${index + 1}` : word;
  return (
    <div className={`${styles.work}${checked ? ` ${styles.workOn}` : ''}`}>
      <Link href={workHref(courseId, blockId, face, index)} className={styles.workText}>
        <span className={styles.workType}>{text}</span>
        {name ? <span className={styles.workName}> · {name}</span> : null}
      </Link>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={checked}
          onChange={() => onToggle(id)}
          aria-label={
            checked ? `${text}: снять отметку «пройдено»` : `${text}: отметить «пройдено»`
          }
        />
        <span className={styles.box} aria-hidden="true">
          <svg className={styles.check} viewBox="0 0 24 24" fill="none">
            <path
              className={styles.checkPath}
              pathLength={1}
              d="M6 12.5 L10 16.5 L18 7.5"
              stroke="#fff"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </label>
    </div>
  );
}

/** Шаг маршрута «Python-подблок»: отдельный полноширинный блок (как инфо-блоки), а не
 * строка внутри карточки номера. Кружок порядкового номера слева на общей линии,
 * «Python» + название подблока, галочка «пройдено» справа. Перехода по клику пока нет
 * (страниц подблоков ещё нет); галочка — тот же namespace `python`, что и на странице
 * «Python» (`pyCourseId`), отметка здесь сразу видна там и наоборот, и идёт в
 * готовность и объём «Плана» наравне с КР/ДЗ. */
function PyStepCard({
  seq,
  name,
  id,
  checked,
  onToggle,
}: {
  seq: number;
  name: string;
  id: string;
  checked: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${checked ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.infoCard} ${styles.pyCard}${checked ? ` ${styles.cardDone}` : ''}`}>
        <span className={styles.pyText}>
          <span className={styles.pyKind}>Python</span>
          <span className={styles.pyName}>{name}</span>
        </span>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(id)}
            aria-label={
              checked
                ? `Python ${name}: снять отметку «пройдено»`
                : `Python ${name}: отметить «пройдено»`
            }
          />
          <span className={`${styles.box} ${checked ? styles.boxOn : ''}`} aria-hidden="true">
            <svg className={styles.check} viewBox="0 0 24 24" fill="none">
              <path
                className={styles.checkPath}
                pathLength={1}
                d="M6 12.5 L10 16.5 L18 7.5"
                stroke="#fff"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </label>
      </div>
    </div>
  );
}

/** Информационный блок маршрута (приветствие, установка ПО, прощание). Полноценный
 * шаг маршрута: кружок порядкового номера слева на общей линии, заголовок и галочка
 * «пройдено» справа (как у работ). Заголовок ведёт на страницу блока, галочка
 * остаётся отдельным тумблером и по ссылке не переходит. */
function InfoCard({
  seq,
  courseId,
  block,
  done,
  onToggle,
}: {
  seq: number;
  courseId: string;
  block: InfoBlock | undefined;
  done: Set<string>;
  onToggle: (id: string) => void;
}) {
  if (!block) return null;
  const { id, title } = block;
  const checked = done.has(id);
  return (
    <div className={styles.rowWrap}>
      <span
        className={`${styles.node}${checked ? ` ${styles.nodeDone}` : ''}`}
        data-node
        aria-hidden="true"
      >
        {seq}
      </span>
      <div className={`${styles.infoCard}${checked ? ` ${styles.cardDone}` : ''}`}>
        <Link href={infoHref(courseId, block.slug)} className={styles.infoTitle}>
          {title}
        </Link>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(id)}
            aria-label={
              checked ? `${title}: снять отметку «пройдено»` : `${title}: отметить «пройдено»`
            }
          />
          <span className={`${styles.box} ${checked ? styles.boxOn : ''}`} aria-hidden="true">
            <svg className={styles.check} viewBox="0 0 24 24" fill="none">
              <path
                className={styles.checkPath}
                pathLength={1}
                d="M6 12.5 L10 16.5 L18 7.5"
                stroke="#fff"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </label>
      </div>
    </div>
  );
}
