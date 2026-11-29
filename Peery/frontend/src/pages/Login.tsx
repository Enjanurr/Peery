
import { GraduationCap, Loader2 } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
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

  const [form, setForm] = useState<LoginPayload>({ email: '', password: '' });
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

    setSubmitting(true);
    try {
      const signedIn = await login({ email: form.email.trim(), password: form.password });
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
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-sm rounded-xl bg-slate-800 p-6 shadow-lg">
        <div className="mb-6 flex items-center gap-2">
          <GraduationCap className="h-6 w-6 text-indigo-400" />
          <h1 className="text-xl font-semibold">Sign in to Peery</h1>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <FormField
            label="Email"
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            error={fieldErrors.email}
            required
          />
          <FormField
            label="Password"
            id="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={handleChange}
            error={fieldErrors.password}
            required
          />

          <div className="-mt-2 flex items-center justify-center gap-1 text-sm text-slate-400">
            <span>Forgot password?</span>
            <Link to="/forgot-password" className="text-indigo-400 hover:underline">
              Click here
            </Link>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 font-medium hover:bg-indigo-500 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-400">
          No account?{' '}
          <Link to="/register" className="text-indigo-400 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
