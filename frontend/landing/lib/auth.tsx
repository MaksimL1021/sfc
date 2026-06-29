'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

/**
 * The three states the UI must support:
 *  - guest  — not logged in
 *  - empty  — logged in, no purchased courses
 *  - owner  — logged in, has at least one course
 *
 * For now this is local UI state driven by the dev StateToggle; later it will be
 * derived from the auth service (JWT) and the user's purchased courses.
 */
export type AuthState = 'guest' | 'empty' | 'owner';

interface AuthContextValue {
  state: AuthState;
  setState: (state: AuthState) => void;
  isAuthed: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>('guest');
  const value = useMemo<AuthContextValue>(
    () => ({ state, setState, isAuthed: state !== 'guest' }),
    [state],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx === null) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
