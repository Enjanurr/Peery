
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.tsx';
import Button from '../components/Button.tsx';
import FormField from '../components/FormField.tsx';
import { useAuth } from '../hooks/useAuth.ts';
import type { LoginPayload, Role } from '../types/auth.ts';
import { parseApiError } from '../utils/errors.ts';
import { ROLES, homePathFor } from '../utils/roles.ts';

interface LocationState {
  from?: { pathname?: string; search?: string; hash?: string };
}

type FieldErrors = Record<string, string>;

const PUBLIC_PATHS = new Set(['/login', '/register', '/forgot-password', '/reset-password']);
const REMEMBERED_EMAIL_KEY = 'peery_remembered_email';

function readRememberedEmail(): string {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeRememberedEmail(email: string | null): void {
  try {
    if (email) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }
  } catch {
    // Ignore storage failures in private browsing or restricted contexts.
  }
}

function resolvePostLoginPath(role: Role, from?: LocationState['from']): string {
  const pathname = from?.pathname;
  if (!pathname || !pathname.startsWith('/') || pathname.startsWith('//') || PUBLIC_PATHS.has(pathname)) {
    return homePathFor(role);
  }
  const allowedForRole =
    pathname === '/profile' ||
    (role === ROLES.INSTRUCTOR && (pathname === '/instructor' || pathname.startsWith('/instructor/'))) ||
    (role === ROLES.STUDENT && (pathname === '/student' || pathname.startsWith('/student/')));

  if (!allowedForRole) {
    return homePathFor(role);
  }
  return `${pathname}${from?.search ?? ''}${from?.hash ?? ''}`;
}

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as LocationState | null)?.from;

  const [initialEmail] = useState<string>(() => readRememberedEmail());
  const [form, setForm] = useState<LoginPayload>(() => ({ email: initialEmail, password: '' }));
  const [rememberEmail, setRememberEmail] = useState<boolean>(() => Boolean(initialEmail));
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  if (user) {
    return <Navigate to={resolvePostLoginPath(user.role, from)} replace />;
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleRememberChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const checked = e.target.checked;
    setRememberEmail(checked);
    if (!checked) {
      writeRememberedEmail(null);
    }
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      errors.password = 'Password is required';
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');

    const clientErrors = validate();
    setFieldErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    const trimmedEmail = form.email.trim();
    setSubmitting(true);
    try {
      const signedIn = await login({ email: trimmedEmail, password: form.password });
      writeRememberedEmail(rememberEmail ? trimmedEmail : null);
      navigate(resolvePostLoginPath(signedIn.role, from), { replace: true });
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="WELCOME TO PEERY"
      title="Good to see you again."
      subtitle="Sign in to your university workspace."
      footer={
        <p className="text-center text-sm text-text-muted">
          New to Peery?{' '}
          <Link to="/register" className="font-medium text-brand hover:text-brand-hover hover:underline">
            Create an account →
          </Link>
        </p>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6" noValidate>
        <FormField
          label="University email"
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@university.edu"
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email}
          required
        />

        <FormField
          label="Password"
          id="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="Enter your password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
          required
          rightAdornment={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {showPassword ? (
                <Eye className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <label
            htmlFor="remember-email"
            className="inline-flex cursor-pointer items-center gap-2 text-text-primary select-none"
          >
            <input
              id="remember-email"
              type="checkbox"
              checked={rememberEmail}
              onChange={handleRememberChange}
              className="h-4 w-4 cursor-pointer rounded border-border-subtle accent-brand focus:ring-2 focus:ring-brand/30"
            />
            <span>Remember me</span>
          </label>
          <Link
            to="/forgot-password"
            className="font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
          >
            {error}
          </p>
        )}

        <Button type="submit" loading={submitting} fullWidth>
          {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
