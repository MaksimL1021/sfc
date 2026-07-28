'use client';

import { ANNOUNCEMENTS, formatAnnouncementDate, type Announcement } from '@/lib/announcements-data';
import { useAnnouncementsRead } from '@/lib/use-announcements';

import styles from './AnnouncementsScreen.module.css';

/**
 * Course-interior «Объявления» — a one-way broadcast feed. Spec: Confluence
 * «Под ключ · Раздел „Объявления"». No local second row (single screen). The
 * feed is reverse-chronological; each card carries an unread green dot (top
 * right) until the student ticks it read manually. Read-state is shared with the
 * course header via useAnnouncementsRead, so the header dot goes dark once the
 * last card is ticked. Screen title and the static intro plate are dropped by
 * author's request: the feed starts right under the course header. Posting is an
 * admin surface, not part of this screen.
 */
export function AnnouncementsScreen({ courseId }: { courseId: string }) {
  const { read, ready, toggle } = useAnnouncementsRead(courseId);
  const feed = [...ANNOUNCEMENTS].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className={styles.page}>
      <div className="container">
        <div className={styles.feed} aria-busy={!ready}>
          {feed.map((a) => (
            <Card key={a.id} item={a} isRead={read.has(a.id)} onToggle={() => toggle(a.id)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Card({
  item,
  isRead,
  onToggle,
}: {
  item: Announcement;
  isRead: boolean;
  onToggle: () => void;
}) {
  return (
    <article className={`${styles.card}${isRead ? ` ${styles.cardRead}` : ''}`}>
      {!isRead && <span className={styles.unread} aria-label="Не прочитано" />}
      <div className={styles.date}>{formatAnnouncementDate(item.date)}</div>
      <h2 className={styles.cardTitle}>{item.title}</h2>
      <p className={styles.text}>{item.text}</p>
      <label className={styles.readRow}>
        <input type="checkbox" checked={isRead} onChange={onToggle} />
        <span className={styles.readBox} aria-hidden="true">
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
        <span className={styles.readLabel}>{isRead ? 'Прочитано' : 'Отметить прочитанным'}</span>
      </label>
    </article>
  );
}
