'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { getMyAccess } from './access-api';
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
import type { AccessGrant, User } from './types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthed: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  /** Replace the cached user after a profile edit returned a fresh representation. */
  applyUser: (user: User) => void;
  /** The current user's course access grants (empty when signed out). */
  myAccess: AccessGrant[];
  /** Re-fetch access grants from the access service (call after a purchase). */
  refreshAccess: () => Promise<void>;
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

/** Load the current user's access grants (empty on any failure / no token). */
async function loadAccess(): Promise<AccessGrant[]> {
  const token = getAccessToken();
  if (token === null) return [];
  try {
    return await getMyAccess(token);
  } catch {
    return [];
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [myAccess, setMyAccess] = useState<AccessGrant[]>([]);

  const refreshAccess = useCallback(async () => {
    setMyAccess(await loadAccess());
  }, []);

  useEffect(() => {
    let active = true;
    loadCurrentUser()
      .then(async (loaded) => {
        if (!active) return;
        setUser(loaded);
        if (loaded) setMyAccess(await loadAccess());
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
    setMyAccess(await loadAccess());
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    // No auto-login: the account is unverified and login is blocked until the
    // user follows the emailed confirmation link.
    await registerUser(input);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setMyAccess([]);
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
      myAccess,
      refreshAccess,
    }),
    [user, loading, login, register, logout, applyUser, myAccess, refreshAccess],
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
