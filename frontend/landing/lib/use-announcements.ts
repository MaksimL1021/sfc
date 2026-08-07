'use client';

import { useCallback } from 'react';

import { ANNOUNCEMENTS } from './announcements-data';
import { useCourseProgress } from './course-progress';

/**
 * Per-user read-state for «Объявления» (namespace `announcements`). Shared by two
 * consumers on the same page — the feed (ticking a card) and the course header
 * (green «есть непрочитанные» dot) — which stay in sync automatically because both
 * read the same course-progress context. Read = manual tick only, per spec «Под
 * ключ · Раздел „Объявления"».
 */
export function useAnnouncementsRead(_courseId: string) {
  const { flags, ready, setFlag } = useCourseProgress();
  const read = flags.announcements;

  const toggle = useCallback(
    (id: string) => setFlag('announcements', id, !read.has(id)),
    [setFlag, read],
  );

  const unread = ANNOUNCEMENTS.reduce((n, a) => (read.has(a.id) ? n : n + 1), 0);

  return { read, ready, toggle, unread, hasUnread: unread > 0 };
}
