'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ContentTask } from '@/lib/content-api';
import { StarIcon, TaskActions } from './TaskCondition';
import styles from './NumberScreen.module.css';

export function WorkTaskCard({
  task,
  children,
  fileActions,
  footer,
  heading,
  index,
  favored,
  favoriteEnabled = Boolean(task),
  toggleFavorite,
  open,
  onToggle,
}: {
  task: Pick<ContentTask, 'file_url' | 'file_url_b' | 'answer'> | undefined;
  children: ReactNode;
  fileActions?: ReactNode;
  footer?: ReactNode;
  heading: ReactNode;
  index: number;
  favored: boolean;
  favoriteEnabled?: boolean;
  toggleFavorite: React.MouseEventHandler<HTMLButtonElement>;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <article className={`${styles.qCard}${open ? ` ${styles.qCardOpen}` : ''}`}>
      <div className={styles.qTop}>
        {heading}
        <button
          type="button"
          className={`${styles.favStar}${favored ? ` ${styles.favStarOn}` : ''}`}
          aria-pressed={favored}
          aria-label={favored ? 'Убрать из избранного' : 'Добавить в избранное'}
          disabled={!favoriteEnabled}
          onClick={toggleFavorite}
        >
          <StarIcon />
        </button>
      </div>
      <div className={styles.qRule} />
      <div className={styles.qCond}>{children}</div>
      <div className={styles.qRule} />
      {footer ?? <TaskActions fileActions={fileActions} task={task} index={index} open={open} onToggle={onToggle} />}
    </article>
  );
}

/**
 * Карусель-степпер: шкала из `count` засечек, активная — «бегунок» с номером, который
 * едет к выбранной задаче с приседанием. Позиция бегунка меряется в пикселях (ref) и
 * обновляется при навигации и ресайзе.
 */
export function Stepper({
  count,
  index,
  onSelect,
  markers,
  fitToWidth = false,
}: {
  count: number;
  index: number;
  onSelect: (i: number) => void;
  fitToWidth?: boolean;
  markers?: ReadonlyArray<{ state: string; label: string }>;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const prevIndex = useRef(index);
  const [resizeTick, setResizeTick] = useState(0);

  const [trackWidth, setTrackWidth] = useState(0);
  const visible = fitToWidth
    ? Math.min(count, Math.max(1, Math.floor((trackWidth + 3) / 27)))
    : count;
  const first = Math.max(0, Math.min(index - Math.floor(visible / 2), count - visible));

  useEffect(() => {
    const track = trackRef.current;
    if (!fitToWidth || !track) return;
    const observer = new ResizeObserver(([entry]) => setTrackWidth(entry.contentRect.width));
    observer.observe(track);
    return () => observer.disconnect();
  }, [fitToWidth]);

  useEffect(() => {
    const onResize = () => setResizeTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const tick = track.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (!tick) return;
    const animate = prevIndex.current !== index;
    const tr = track.getBoundingClientRect();
    const kr = tick.getBoundingClientRect();
    if (!animate) thumb.style.transition = 'none';
    thumb.style.left = `${kr.left - tr.left - 3}px`;
    thumb.style.width = `${kr.width + 6}px`;
    if (!animate) {
      void thumb.offsetWidth;
      thumb.style.transition = '';
    } else {
      thumb.classList.remove(styles.flow);
      void thumb.offsetWidth; // рестарт keyframe-анимации приседания
      thumb.classList.add(styles.flow);
    }
    prevIndex.current = index;
  }, [index, count, resizeTick, visible, trackWidth]);

  return (
    <div className={styles.carousel}>
      <div className={styles.step}>
        <button
          type="button"
          className={styles.navBtn}
          disabled={index === 0}
          onClick={() => onSelect(index - 1)}
          aria-label="Предыдущая задача"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
        <div className={styles.stepTrack} ref={trackRef}>
          {Array.from({ length: visible }, (_, offset) => first + offset).map(k => (
            <button
              key={k}
              type="button"
              className={styles.stepTick}
              data-i={k}
              data-answer-state={markers?.[k]?.state}
              title={markers?.[k] ? `Задача ${k + 1} · ${markers[k].label}` : undefined}
              aria-current={k === index ? 'step' : undefined}
              onClick={() => onSelect(k)}
              aria-label={markers?.[k] ? `Задача ${k + 1}, ${markers[k].label}` : `Задача ${k + 1}`}
            >
              <span className={styles.stepNum}>{k + 1}</span>
            </button>
          ))}
          <div className={styles.stepThumb} data-active-answer={markers?.[index]?.state} ref={thumbRef}>
            {index + 1}
          </div>
        </div>
        <button
          type="button"
          className={styles.navBtn}
          disabled={index === count - 1}
          onClick={() => onSelect(index + 1)}
          aria-label="Следующая задача"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
