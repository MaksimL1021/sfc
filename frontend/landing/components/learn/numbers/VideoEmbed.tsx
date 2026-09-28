'use client';

import styles from './NumberScreen.module.css';

/**
 * Встроенный плеер разбора. Само видео мы не храним: в базе лежит ссылка на
 * внешний плеер, и здесь она превращается в кадр с нужной позицией.
 *
 * Перемотка сделана сменой `key`: iframe пересоздаётся с новым временем старта.
 * Отдельного API у плееров нет (у YouTube оно требует их js-библиотеки), а
 * пересоздание кадра работает одинаково у всех и не тянет зависимостей.
 *
 * Незнакомый адрес не ломает страницу: показываем ссылку «Смотреть разбор»,
 * открывать её всё равно у источника.
 */

/** «02:40» или «1:02:40» → секунды. Мусор считаем нулём: лучше начать сначала,
 *  чем уронить страницу из-за опечатки в таймкоде. */
export function toSeconds(time: string): number {
  const parts = time.split(':').map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** Адрес кадра для известных плееров; null — адрес незнакомый. */
export function embedUrl(url: string, startSeconds: number): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.replace(/^www\./, '');
  const start = Math.max(0, Math.floor(startSeconds));

  if (host === 'youtu.be') {
    return `https://www.youtube.com/embed${parsed.pathname}?start=${start}`;
  }
  if (host.endsWith('youtube.com')) {
    const id = parsed.searchParams.get('v') ?? parsed.pathname.split('/').pop();
    return id ? `https://www.youtube.com/embed/${id}?start=${start}` : null;
  }
  if (host.endsWith('rutube.ru')) {
    const id = parsed.pathname.split('/').filter(Boolean).pop();
    return id ? `https://rutube.ru/play/embed/${id}/?t=${start}` : null;
  }
  if (host.endsWith('kinescope.io')) {
    const id = parsed.pathname.split('/').filter(Boolean).pop();
    return id ? `https://kinescope.io/embed/${id}#t=${start}` : null;
  }
  if (host.endsWith('vk.com') || host.endsWith('vkvideo.ru')) {
    // У ВК адрес встраивания уже готовый (video_ext.php) — отдаём как есть,
    // добавив позицию; обычную ссылку на видео во встраиваемую не превратить.
    if (parsed.pathname.includes('video_ext.php')) {
      parsed.searchParams.set('t', `${start}s`);
      return parsed.toString();
    }
    return null;
  }
  return null;
}

export function VideoEmbed({ url, startSeconds }: { url: string; startSeconds: number }) {
  const src = embedUrl(url, startSeconds);

  if (src === null) {
    return (
      <div className={styles.videoBlankText}>
        <a href={url} target="_blank" rel="noreferrer">
          Смотреть разбор
        </a>
      </div>
    );
  }

  return (
    <iframe
      // Пересоздание кадра — и есть перемотка: позиция задаётся только в адресе.
      key={src}
      className={styles.videoFrame}
      src={src}
      title="Видео-разбор работы"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
    />
  );
}
