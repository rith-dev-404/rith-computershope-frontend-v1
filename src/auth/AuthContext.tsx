import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { fetchCurrentUser, loginRequest, registerRequest } from '@/api/auth';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { ShieldIcon } from '@/components/Icons';
import type { AuthUser, Role } from '@/types';
import {
  AUTH_UNAUTHORIZED_EVENT,
  clearSession,
  getExpiresAt,
  getStoredToken,
  getStoredUser,
  saveSession,
  updateStoredUser,
} from './session';

interface AuthContextValue {
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<AuthUser>;
  register: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const lastProfileCheckRef = useRef(0);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<AuthUser> => {
    const response = await loginRequest({ username, password });
    let nextUser: AuthUser = { username: response.username, role: response.role };
    saveSession(response.token, response.expiresIn, nextUser);

    // Best effort: load id and confirmed profile so self-actions and role checks are accurate.
    try {
      const me = await fetchCurrentUser();
      nextUser = { id: me.id, username: me.username, role: me.role };
      updateStoredUser(nextUser);
    } catch {
      // Keep the identity from the login response if /auth/me is unreachable.
    }

    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(
    async (username: string, password: string): Promise<AuthUser> => {
      await registerRequest({ username, password });
      return login(username, password);
    },
    [login],
  );

  // Handle 401s raised anywhere in the HTTP client, and cross-tab login/logout.
  useEffect(() => {
    const onUnauthorized = () => {
      clearSession();
      setUser(null);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith('rith.auth.')) {
        setUser(getStoredUser());
      }
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, onUnauthorized);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Verify stored token on mount so disabled accounts or changed roles are reflected.
  useEffect(() => {
    if (!getStoredToken()) return;
    let cancelled = false;

    fetchCurrentUser()
      .then((me) => {
        if (cancelled) return;
        if (!me.enabled) {
          logout();
          return;
        }
        const fresh: AuthUser = { id: me.id, username: me.username, role: me.role };
        updateStoredUser(fresh);
        setUser(fresh);
      })
      .catch(() => {
        // 401 clears the session via the http client; network errors keep the cached session.
      });

    return () => {
      cancelled = true;
    };
  }, [logout]);

  // Proactively log out when the JWT expiry time passes, and refresh profile when tab regains focus.
  useEffect(() => {
    if (!user) return;

    const expiresAt = getExpiresAt();
    let timer: number | undefined;
    if (expiresAt && expiresAt > Date.now()) {
      timer = window.setTimeout(() => logout(), Math.min(expiresAt - Date.now(), 2_147_000_000));
    }

    const onFocus = () => {
      const now = Date.now();
      if (now - lastProfileCheckRef.current < 15_000 || !getStoredToken()) return;
      lastProfileCheckRef.current = now;
      fetchCurrentUser()
        .then((me) => {
          if (!me.enabled) {
            logout();
            return;
          }
          const fresh: AuthUser = { id: me.id, username: me.username, role: me.role };
          updateStoredUser(fresh);
          setUser((prev) =>
            prev && prev.role === fresh.role && prev.username === fresh.username ? prev : fresh,
          );
        })
        .catch(() => {
          // Ignore transient errors; 401 is handled globally.
        });
    };

    window.addEventListener('focus', onFocus);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: Role[];
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <section className="card access-denied">
        <EmptyState
          icon={<ShieldIcon size={28} />}
          title="You do not have access to this page"
          description={`Your role (${user.role}) is not allowed here. Switch to an authorized account or go back to the dashboard.`}
          action={
            <Link to="/" replace>
              <Button variant="secondary">Back to dashboard</Button>
            </Link>
          }
        />
      </section>
    );
  }

  return <>{children}</>;
}

export function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();

  if (user) {
    const state = location.state as { from?: string } | null;
    const from = state?.from && state.from !== '/login' ? state.from : '/';
    return <Navigate to={from} replace />;
  }

  return <>{children}</>;
}
