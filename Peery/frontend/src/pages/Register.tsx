import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.tsx';
import Button from '../components/Button.tsx';
import FormField from '../components/FormField.tsx';
import SelectField from '../components/SelectField.tsx';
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

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<RegisterFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  if (user) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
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

  return (
    <AuthLayout
      title="Create your account"
      footer={
        <p className="text-center text-sm text-text-muted">
          Already registered?{' '}
          <Link to="/login" className="text-brand-accent hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        <FormField
          label="Full name"
          id="fullName"
          autoComplete="name"
          value={form.fullName}
          onChange={handleChange}
          error={fieldErrors.fullName}
          required
        />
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
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
          required
        />
        <FormField
          label="Confirm password"
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={fieldErrors.confirmPassword}
          required
        />

        <SelectField label="I am a" id="role" value={form.role} onChange={handleChange}>
          <option value={ROLES.STUDENT}>Student</option>
          <option value={ROLES.INSTRUCTOR}>Instructor</option>
        </SelectField>

        {form.role === ROLES.INSTRUCTOR && (
          <FormField
            label="Instructor invite code"
            id="inviteCode"
            value={form.inviteCode}
            onChange={handleChange}
            error={fieldErrors.inviteCode}
            required
          />
        )}

        {error && (
          <p role="alert" className="rounded-[var(--radius-control)] bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        <Button type="submit" loading={submitting} fullWidth>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}