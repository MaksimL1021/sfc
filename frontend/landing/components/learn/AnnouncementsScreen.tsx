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
 * last card is ticked. Intro plate on top is a static instruction, not an
 * announcement (no dot, out of the unread count). Posting is an admin surface,
 * not part of this screen.
 */
export function AnnouncementsScreen({ courseId }: { courseId: string }) {
  const { read, ready, toggle } = useAnnouncementsRead(courseId);
  const feed = [...ANNOUNCEMENTS].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.title}>Объявления</h1>
          <p className={styles.lead}>Важное от команды курса. Читаем, отвечать нельзя.</p>
        </header>

        <div className={styles.intro}>
          Тут главные анонсы курса: новости, разборы, орг-моменты. Отметь галочкой, чтобы сообщение
          считалось прочитанным. Само по себе открытие ничего не отмечает.
        </div>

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
        <span className={styles.readBox} aria-hidden="true" />
        <span className={styles.readLabel}>{isRead ? 'Прочитано' : 'Отметить прочитанным'}</span>
      </label>
    </article>
  );
}
