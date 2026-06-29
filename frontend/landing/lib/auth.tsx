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
import type { User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthed: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  /** Preview flag for the empty/owner course states (until a courses service exists). */
  hasCourses: boolean;
  setHasCourses: (value: boolean) => void;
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
  const [hasCourses, setHasCourses] = useState(false);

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

  const register = useCallback(
    async (input: RegisterInput) => {
      await registerUser(input);
      await login({ email: input.email, password: input.password });
    },
    [login],
  );

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setHasCourses(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthed: user !== null,
      login,
      register,
      logout,
      hasCourses,
      setHasCourses,
    }),
    [user, loading, login, register, logout, hasCourses],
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
