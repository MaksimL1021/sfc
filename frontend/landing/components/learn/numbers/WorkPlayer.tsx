'use client';

import { useEffect, useRef } from 'react';

import styles from './NumberScreen.module.css';

/**
 * Плеер разбора. Файл лежит в нашем хранилище, сюда приходит подписанная ссылка,
 * поэтому это обычный `<video>`, а не чужой встроенный кадр.
 *
 * Перемотка точная: ставим `currentTime`. Раньше, когда разбор был ссылкой на
 * внешний плеер, для этого приходилось пересоздавать iframe с новым `start`.
 *
 * `preload="metadata"` — тянем только заголовок файла: разборы тяжёлые, и качать
 * их целиком при открытии страницы незачем, пока ученик не нажал play.
 */
export function WorkPlayer({ src, seekTo }: { src: string; seekTo: number }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // Метаданные могли ещё не приехать — тогда ставим позицию, когда они придут.
    if (video.readyState >= 1) {
      video.currentTime = seekTo;
      return;
    }
    const onReady = () => {
      video.currentTime = seekTo;
    };
    video.addEventListener('loadedmetadata', onReady, { once: true });
    return () => video.removeEventListener('loadedmetadata', onReady);
  }, [src, seekTo]);

  return <video ref={ref} className={styles.videoFrame} src={src} controls preload="metadata" />;
}

/** «02:40» или «1:02:40» → секунды. Мусор считаем нулём: лучше начать сначала,
 *  чем уронить страницу из-за опечатки в таймкоде. */
export function toSeconds(time: string): number {
  const parts = time.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}
