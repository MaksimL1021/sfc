'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import {
  clearTokens,
  fetchMe,
  getAccessToken,
  getRefreshToken,
  loginRequest,
  refreshRequest,
  registerUser,
  storeTokens,
  type LoginInput,
  type RegisterInput,
} from './auth-api';
import type { AccessState } from './courses';
import type { User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthed: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  /** Replace the cached user after a profile edit returned a fresh representation. */
  applyUser: (user: User) => void;
  /** Dev-превью доступа к купленным курсам, пока нет сервисов courses/access:
   * 'none' — без покупок, 'active' — доступ открыт, 'expired' — доступ истёк. */
  coursesPreview: AccessState;
  setCoursesPreview: (value: AccessState) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function loadCurrentUser(): Promise<User | null> {
  const access = getAccessToken();
  if (access === null) return null;
  try {
    return await fetchMe(access);
  } catch {
    // access expired — try a refresh, then retry once
    const refresh = getRefreshToken();
    if (refresh === null) {
      clearTokens();
      return null;
    }
    try {
      const tokens = await refreshRequest(refresh);
      storeTokens(tokens);
      return await fetchMe(tokens.access_token);
    } catch {
      clearTokens();
      return null;
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [coursesPreview, setCoursesPreview] = useState<AccessState>('none');

  useEffect(() => {
    let active = true;
    loadCurrentUser()
      .then((loaded) => {
        if (active) setUser(loaded);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const tokens = await loginRequest(input);
    storeTokens(tokens);
    setUser(await fetchMe(tokens.access_token));
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    // No auto-login: the account is unverified and login is blocked until the
    // user follows the emailed confirmation link.
    await registerUser(input);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setCoursesPreview('none');
  }, []);

  const applyUser = useCallback((next: User) => {
    setUser(next);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthed: user !== null,
      login,
      register,
      logout,
      applyUser,
      coursesPreview,
      setCoursesPreview,
    }),
    [user, loading, login, register, logout, applyUser, coursesPreview],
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
