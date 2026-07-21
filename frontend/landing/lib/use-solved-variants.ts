'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Per-user «решено» state for variant tiles, persisted to localStorage keyed by
 * course. Manual tick only (no auto-check), per spec «Под ключ · Раздел
 * „Варианты"». SSR-safe: starts empty, hydrates in an effect (no localStorage on
 * the server, so the first client render matches the server markup). Single
 * consumer (VariantsScreen); still listens to cross-tab `storage` so a tick in
 * another tab reflects here. The set is keyed by the variant `id`.
 */
const storageKey = (courseId: string) => `sfc:var:${courseId}:solved`;

export function useSolvedVariants(courseId: string) {
  const [solved, setSolved] = useState<Set<string>>(new Set());

  const load = useCallback(() => {
    try {
      const raw = localStorage.getItem(storageKey(courseId));
      setSolved(raw ? new Set(JSON.parse(raw) as string[]) : new Set());
    } catch {
      setSolved(new Set());
    }
  }, [courseId]);

  useEffect(() => {
    load();
    const onChange = () => load();
    window.addEventListener('storage', onChange);
    return () => window.removeEventListener('storage', onChange);
  }, [load]);

  const toggle = useCallback(
    (id: string) => {
      setSolved((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        try {
          localStorage.setItem(storageKey(courseId), JSON.stringify([...next]));
        } catch {
          /* private mode — состояние живёт только в этой вкладке */
        }
        return next;
      });
    },
    [courseId],
  );

  return { solved, toggle };
}
