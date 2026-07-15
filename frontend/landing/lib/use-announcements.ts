'use client';

import { useCallback, useEffect, useState } from 'react';

import { ANNOUNCEMENTS } from './announcements-data';

/**
 * Per-user read-state for «Объявления», persisted to localStorage. Shared by two
 * consumers that must stay in sync on the same page: the announcements feed
 * (ticking a card) and the course header (green «есть непрочитанные» dot next to
 * «Объявления»). Sync is event-based: a toggle writes storage and dispatches a
 * window event; every hook instance re-reads on that event and on cross-tab
 * `storage`. SSR-safe: starts empty, hydrates in an effect (no localStorage on
 * the server). Read = manual tick only, per spec «Под ключ · Раздел „Объявления"».
 */
const EVENT = 'sfc:ann-read';
const storageKey = (courseId: string) => `sfc:ann:${courseId}:read`;

export function useAnnouncementsRead(courseId: string) {
  const [read, setRead] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  const load = useCallback(() => {
    try {
      const raw = localStorage.getItem(storageKey(courseId));
      setRead(raw ? new Set(JSON.parse(raw) as string[]) : new Set());
    } catch {
      setRead(new Set());
    }
  }, [courseId]);

  useEffect(() => {
    load();
    setReady(true);
    const onChange = () => load();
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, [load]);

  const toggle = useCallback(
    (id: string) => {
      // Считаем следующее множество из текущего снимка и пишем в storage
      // СИНХРОННО, до dispatch — чтобы шапка, слушающая событие, прочитала
      // уже свежее значение (не гонка с батчингом setState).
      const next = new Set(read);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(storageKey(courseId), JSON.stringify([...next]));
      } catch {
        /* private mode — состояние живёт только в этой вкладке */
      }
      setRead(next);
      window.dispatchEvent(new Event(EVENT));
    },
    [read, courseId],
  );

  const unread = ANNOUNCEMENTS.reduce((n, a) => (read.has(a.id) ? n : n + 1), 0);

  return { read, ready, toggle, unread, hasUnread: unread > 0 };
}
