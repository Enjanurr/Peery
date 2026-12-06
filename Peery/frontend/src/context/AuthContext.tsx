/* eslint-disable react-refresh/only-export-components */
import axios from 'axios';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as authApi from '../api/authApi.ts';
import { LOGOUT_EVENT, TOKEN_KEY } from '../api/axiosClient.ts';
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '../types/auth.ts';
import { clearApiCache } from '../utils/apiCache.ts';
import { parseApiError } from '../utils/errors.ts';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionError: string;
  isAuthenticated: boolean;
  login: (credentials: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  retrySession: () => void;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  // If a token exists we must confirm it with the backend before rendering guarded routes.
  const [loading, setLoading] = useState<boolean>(() => Boolean(localStorage.getItem(TOKEN_KEY)));
  const [sessionError, setSessionError] = useState<string>('');
  const [restoreAttempt, setRestoreAttempt] = useState<number>(0);

  // Restore the session on first load (and on explicit retry).
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return undefined;

    let cancelled = false;
    authApi
      .getMe()
      .then((me) => {
        if (!cancelled) {
          setUser(me);
          setSessionError('');
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Only discard the stored JWT when the server explicitly rejects it as 401.
        // Transient network / 5xx outages keep the token intact so the user can retry.
        if (axios.isAxiosError(err) && err.response?.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
          setSessionError('');
        } else {
          setSessionError(parseApiError(err).message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [restoreAttempt]);

  // The axios interceptor fires this when a protected call returns 401.
  useEffect(() => {
    const handleForcedLogout = () => {
      clearApiCache();
      setUser(null);
      setSessionError('');
    };
    window.addEventListener(LOGOUT_EVENT, handleForcedLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, handleForcedLogout);
  }, []);

  const startSession = useCallback(({ token, user: sessionUser }: AuthResponse): User => {
    clearApiCache();
    localStorage.setItem(TOKEN_KEY, token);
    setUser(sessionUser);
    setSessionError('');
    setLoading(false);
    return sessionUser;
  }, []);

  const login = useCallback(
    async (credentials: LoginPayload): Promise<User> =>
      startSession(await authApi.login(credentials)),
    [startSession],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<User> =>
      startSession(await authApi.register(payload)),
    [startSession],
  );

  const logout = useCallback((): void => {
    clearApiCache();
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setSessionError('');
  }, []);

  const retrySession = useCallback((): void => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      setSessionError('');
      return;
    }
    setLoading(true);
    setSessionError('');
    setRestoreAttempt((n) => n + 1);
  }, []);

  const refreshUser = useCallback(async (): Promise<void> => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    const me = await authApi.getMe();
    setUser(me);
    setSessionError('');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      sessionError,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      retrySession,
      refreshUser,
    }),
    [user, loading, sessionError, login, register, logout, retrySession, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}