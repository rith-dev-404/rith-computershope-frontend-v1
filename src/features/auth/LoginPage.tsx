import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { MonitorIcon } from '@/components/Icons';
import { Alert } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { getErrorMessage } from '@/lib/errors';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const state = location.state as { from?: string } | null;
  const from = state?.from && state.from !== '/login' ? state.from : '/';

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setPassword('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUsername = username.trim();

    if (!cleanUsername) {
      setError('Username is required.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (mode === 'login') await login(cleanUsername, password);
      else await register(cleanUsername, password);
      navigate(from, { replace: true });
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-logo">
            <MonitorIcon size={24} />
          </span>
          <div>
            <h1 className="auth-title">Rith Computer Shop</h1>
            <p className="auth-subtitle">Sign in to manage your shop</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'auth-tab auth-tab--active' : 'auth-tab'}
            onClick={() => switchMode('login')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'auth-tab auth-tab--active' : 'auth-tab'}
            onClick={() => switchMode('register')}
          >
            Register (Saler)
          </button>
        </div>

        {mode === 'register' && (
          <Alert tone="info" title="Public registration">
            New self-registered accounts always get the <strong>SALER</strong> role. Only an admin can
            create ADMIN or STAFF accounts from the Users page.
          </Alert>
        )}

        {error && (
          <Alert tone="danger" title={mode === 'login' ? 'Sign in failed' : 'Registration failed'}>
            {error}
          </Alert>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <Field label="Username" htmlFor="login-username" required>
            <Input
              id="login-username"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. admin"
              autoComplete="username"
              maxLength={100}
              autoFocus
            />
          </Field>

          <Field label="Password" htmlFor="login-password" required>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter your password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </Field>

          <Button
            type="submit"
            loading={busy}
            className="auth-submit"
          >
            {mode === 'login' ? 'Sign in' : 'Create account & sign in'}
          </Button>
        </form>

      </div>
    </div>
  );
}
