import { Eye, EyeOff, GraduationCap, Presentation } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.tsx';
import Button from '../components/Button.tsx';
import FormField from '../components/FormField.tsx';
import { useAuth } from '../hooks/useAuth.ts';
import type { Role } from '../types/auth.ts';
import { parseApiError } from '../utils/errors.ts';
import { passwordProblem } from '../utils/profileErrors.ts';
import { ROLES, homePathFor } from '../utils/roles.ts';

interface RegisterFormState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: Role;
  inviteCode: string;
}

type FieldErrors = Record<string, string>;

const EMPTY_FORM: RegisterFormState = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: ROLES.STUDENT,
  inviteCode: '',
};

const ROLE_OPTIONS: Array<{ value: Role; label: string; icon: typeof GraduationCap }> = [
  { value: ROLES.STUDENT, label: 'Student', icon: GraduationCap },
  { value: ROLES.INSTRUCTOR, label: 'Instructor', icon: Presentation },
];

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<RegisterFormState>(EMPTY_FORM);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  if (user) {
    return <Navigate to={homePathFor(user.role)} replace />;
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

  const handleSelectRole = (role: Role): void => {
    setForm((prev) => ({ ...prev, role }));
    setFieldErrors((prev) => {
      if (!prev.role && !(role === ROLES.STUDENT && prev.inviteCode)) return prev;
      const next = { ...prev };
      delete next.role;
      if (role === ROLES.STUDENT) delete next.inviteCode;
      return next;
    });
  };

  // Quick client-side checks mirroring backend rules; the backend remains the source of truth.
  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!form.fullName.trim()) {
      errors.fullName = 'Full name is required';
    } else if (form.fullName.trim().length > 100) {
      errors.fullName = 'Full name must be at most 100 characters';
    }
    const trimmedEmail = form.email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email is required';
    } else if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address';
    }
    const pwdIssue = passwordProblem(form.password);
    if (pwdIssue) errors.password = pwdIssue;
    if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    if (form.role === ROLES.INSTRUCTOR && !form.inviteCode.trim()) {
      errors.inviteCode = 'Invite code is required for instructors';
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
      const created = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        inviteCode: form.role === ROLES.INSTRUCTOR ? form.inviteCode : undefined,
      });
      navigate(homePathFor(created.role), { replace: true });
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const submitLabel =
    form.role === ROLES.INSTRUCTOR ? 'Create instructor account' : 'Create student account';

  return (
    <AuthLayout
      title="Make teamwork count."
      subtitle="Create your Peery account."
      footer={
        <p className="text-center text-sm text-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand hover:text-brand-hover hover:underline">
            Sign in →
          </Link>
        </p>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
        {/* Role selection cards matching Figma 141:20320 / 141:20390 */}
        <div className="space-y-2">
          <p id="register-role-label" className="text-sm font-semibold text-text-primary">
            I am a…
          </p>
          <div
            role="radiogroup"
            aria-labelledby="register-role-label"
            className="grid grid-cols-2 gap-3"
          >
            {ROLE_OPTIONS.map(({ value, label, icon: Icon }) => {
              const selected = form.role === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectRole(value)}
                  className={`flex min-h-[64px] cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-3 py-3 text-left transition focus:outline-none focus:ring-2 focus:ring-brand/30 ${
                    selected
                      ? 'border-2 border-brand bg-brand-soft text-brand'
                      : 'border border-border-subtle bg-surface-card text-text-primary hover:border-brand/50 hover:bg-surface-base'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${selected ? 'text-brand' : 'text-text-muted'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{label}</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                      selected ? 'border-brand bg-surface-card' : 'border-border-subtle bg-surface-card'
                    }`}
                  >
                    {selected && <span className="h-2 w-2 rounded-full bg-brand" />}
                  </span>
                </button>
              );
            })}
          </div>
          {fieldErrors.role && (
            <p className="text-xs font-medium text-status-danger-ink">{fieldErrors.role}</p>
          )}
        </div>

        <FormField
          label="Full name"
          id="fullName"
          autoComplete="name"
          placeholder="Maya Lee"
          value={form.fullName}
          onChange={handleChange}
          error={fieldErrors.fullName}
          required
        />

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
          autoComplete="new-password"
          placeholder="Create a password"
          helperText="Use 8–72 characters."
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

        <FormField
          label="Confirm password"
          id="confirmPassword"
          type={showConfirmPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={fieldErrors.confirmPassword}
          required
          rightAdornment={
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              aria-pressed={showConfirmPassword}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {showConfirmPassword ? (
                <Eye className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          }
        />

        {form.role === ROLES.INSTRUCTOR && (
          <FormField
            label="Instructor invite code"
            id="inviteCode"
            placeholder="Enter your instructor invite code"
            helperText="Required. Get your invite code from your administrator."
            value={form.inviteCode}
            onChange={handleChange}
            error={fieldErrors.inviteCode}
            required
          />
        )}

        {error && (
          <p
            role="alert"
            className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
          >
            {error}
          </p>
        )}

        <Button type="submit" loading={submitting} fullWidth>
          {submitting ? 'Creating account…' : submitLabel}
        </Button>
      </form>
    </AuthLayout>
  );
}