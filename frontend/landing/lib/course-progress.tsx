'use client';

/**
 * Single source of truth for a user's progress inside one course. Loads the whole
 * course progress once (one GET) when mounted under /learn, holds it as per-namespace
 * Sets, and pushes every toggle to the progress service optimistically (revert on
 * failure). All the per-feature hooks (favorites, plan, variants, python, works,
 * announcements) are thin adapters over this context — the backend stores opaque
 * ids per namespace, so they share one store instead of six localStorage buckets.
 *
 * Requires an authenticated user; the /learn area is gated by {@link LearnGate}.
 */

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { getAccessToken } from './auth-api';
import { useAuth } from './auth';
import {
  PROGRESS_NAMESPACES,
  getProgress,
  setProgressFlag,
  type ProgressNamespace,
} from './progress-api';

type Flags = Record<ProgressNamespace, Set<string>>;

function emptyFlags(): Flags {
  return PROGRESS_NAMESPACES.reduce((acc, ns) => {
    acc[ns] = new Set<string>();
    return acc;
  }, {} as Flags);
}

interface CourseProgressValue {
  /** Marked item ids per namespace. Every namespace is always present. */
  flags: Flags;
  /** False until the initial load finishes (SSR-safe: starts false). */
  ready: boolean;
  /** Set or clear one marker (optimistic; reverts if the request fails). */
  setFlag: (namespace: ProgressNamespace, itemId: string, done: boolean) => void;
}

const CourseProgressContext = createContext<CourseProgressValue | null>(null);

export function CourseProgressProvider({
  courseId,
  children,
}: {
  courseId: string;
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  const [flags, setFlags] = useState<Flags>(emptyFlags);
  const [ready, setReady] = useState(false);

  // Load the whole course progress once the session is known. Guests get an empty
  // store (the gate redirects them anyway); a fetch failure keeps it empty too.
  useEffect(() => {
    if (loading) return;
    const token = user ? getAccessToken() : null;
    if (!token) {
      setFlags(emptyFlags());
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    getProgress(courseId, token)
      .then((state) => {
        if (!active) return;
        const next = emptyFlags();
        for (const ns of PROGRESS_NAMESPACES) next[ns] = new Set(state.flags[ns] ?? []);
        setFlags(next);
      })
      .catch(() => {
        /* keep empty — the UI simply shows nothing marked */
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [courseId, user, loading]);

  const setFlag = useCallback(
    (namespace: ProgressNamespace, itemId: string, done: boolean) => {
      setFlags((prev) => {
        const next = new Set(prev[namespace]);
        if (done) next.add(itemId);
        else next.delete(itemId);
        return { ...prev, [namespace]: next };
      });
      const token = getAccessToken();
      if (!token) return;
      setProgressFlag(courseId, namespace, itemId, done, token).catch(() => {
        // Revert the optimistic change so the UI matches the server again.
        setFlags((prev) => {
          const revert = new Set(prev[namespace]);
          if (done) revert.delete(itemId);
          else revert.add(itemId);
          return { ...prev, [namespace]: revert };
        });
      });
    },
    [courseId],
  );

  const value = useMemo<CourseProgressValue>(
    () => ({ flags, ready, setFlag }),
    [flags, ready, setFlag],
  );

  return <CourseProgressContext.Provider value={value}>{children}</CourseProgressContext.Provider>;
}

export function useCourseProgress(): CourseProgressValue {
  const ctx = useContext(CourseProgressContext);
  if (ctx === null) {
    throw new Error('useCourseProgress must be used within a CourseProgressProvider');
  }
  return ctx;
}

/**
 * Auth gate for the whole /learn area: progress needs a logged-in user, so an
 * anonymous visitor is redirected to /login (same pattern as the profile shell).
 * Renders nothing until the session is known.
 */
export function LearnGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) return null;
  return <>{children}</>;
}
