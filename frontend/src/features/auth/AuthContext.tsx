import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { registerUnauthorizedListener } from '@/lib/api/client';
import {
  fetchCurrentUser,
  loginAccount,
  registerAccount,
} from '@/lib/api/endpoints';
import { isApiError } from '@/lib/api/errors';
import type {
  AccountUser,
  LoginPayload,
  RegisterPayload,
} from '@/lib/api/types';
import {
  clearStoredToken,
  readStoredToken,
  writeStoredToken,
} from '@/lib/token';

export type AuthStatus =
  | 'initializing'
  | 'authenticated'
  | 'unauthenticated'
  | 'service_unavailable';

interface AuthContextValue {
  status: AuthStatus;
  token: string | null;
  user: AccountUser | null;
  sessionNotice: string | null;
  restoreError: unknown;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: (notice?: string) => void;
  retrySessionRestore: () => void;
  refreshUser: () => Promise<void>;
  clearSessionNotice: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const [token, setToken] = React.useState<string | null>(() => readStoredToken());
  const [user, setUser] = React.useState<AccountUser | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>(() =>
    readStoredToken() ? 'initializing' : 'unauthenticated',
  );
  const [sessionNotice, setSessionNotice] = React.useState<string | null>(null);
  const [restoreError, setRestoreError] = React.useState<unknown>(null);
  const [restoreAttempt, setRestoreAttempt] = React.useState(0);

  const clearSession = React.useCallback(
    (notice?: string) => {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setRestoreError(null);
      setRestoreAttempt(0);
      setStatus('unauthenticated');
      if (notice) {
        setSessionNotice(notice);
      }
      // Clear all cached server state to prevent cross-account leakage.
      queryClient.clear();
    },
    [queryClient],
  );

  // Register global listener for 401 responses on protected requests.
  React.useEffect(() => {
    registerUnauthorizedListener(() => {
      clearSession('Your session expired or is no longer valid. Please sign in again.');
    });
    return () => {
      registerUnauthorizedListener(null);
    };
  }, [clearSession]);

  // Restore & validate session using GET /auth/me on startup or retry.
  React.useEffect(() => {
    if (!token) {
      setStatus('unauthenticated');
      setUser(null);
      return;
    }

    if (user && restoreAttempt === 0) {
      setStatus('authenticated');
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setStatus('initializing');
    setRestoreError(null);

    fetchCurrentUser(token, controller.signal)
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('authenticated');
        setRestoreError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || controller.signal.aborted) return;
        if (isApiError(err) && err.status === 401) {
          clearSession('Your session expired. Please sign in again.');
          return;
        }
        // Network error or 503 during startup: keep token in memory/sessionStorage so user can retry.
        setRestoreError(err);
        setStatus('service_unavailable');
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // Intentionally keyed on token and restoreAttempt (not user) to avoid looping after login.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, restoreAttempt]);

  const login = React.useCallback(
    async (payload: LoginPayload) => {
      const response = await loginAccount(payload);
      queryClient.clear();
      writeStoredToken(response.token);
      setRestoreAttempt(0);
      setToken(response.token);
      setUser(response.user);
      setSessionNotice(null);
      setRestoreError(null);
      setStatus('authenticated');
    },
    [queryClient],
  );

  const register = React.useCallback(
    async (payload: RegisterPayload) => {
      const response = await registerAccount(payload);
      queryClient.clear();
      writeStoredToken(response.token);
      setRestoreAttempt(0);
      setToken(response.token);
      setUser(response.user);
      setSessionNotice(null);
      setRestoreError(null);
      setStatus('authenticated');
    },
    [queryClient],
  );

  const logout = React.useCallback(
    (notice?: string) => {
      clearSession(notice);
    },
    [clearSession],
  );

  const retrySessionRestore = React.useCallback(() => {
    setRestoreAttempt((n) => n + 1);
  }, []);

  const refreshUser = React.useCallback(async () => {
    if (!token) return;
    const me = await fetchCurrentUser(token);
    setUser(me);
  }, [token]);

  const clearSessionNotice = React.useCallback(() => {
    setSessionNotice(null);
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      status,
      token,
      user,
      sessionNotice,
      restoreError,
      login,
      register,
      logout,
      retrySessionRestore,
      refreshUser,
      clearSessionNotice,
    }),
    [
      status,
      token,
      user,
      sessionNotice,
      restoreError,
      login,
      register,
      logout,
      retrySessionRestore,
      refreshUser,
      clearSessionNotice,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
