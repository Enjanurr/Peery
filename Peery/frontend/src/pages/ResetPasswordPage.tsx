import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../api/profileApi.ts';
import AuthLayout from '../components/AuthLayout.tsx';
import Button from '../components/Button.tsx';
import FormField from '../components/FormField.tsx';
import { getProfileErrorMessage, isInvalidResetToken, passwordProblem } from '../utils/profileErrors.ts';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';

  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [linkDead, setLinkDead] = useState<boolean>(false);
  const [done, setDone] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');

    const problem = passwordProblem(newPassword);
    if (problem) {
      setError(problem);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword({ token, newPassword });
      setDone(true);
    } catch (err) {
      setError(getProfileErrorMessage(err));
      setLinkDead(isInvalidResetToken(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="Choose a new password">
        <div className="space-y-4">
          <p role="alert" className="rounded-[var(--radius-control)] bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            This reset link is missing its token. Open the link from your email again, or request a new one.
          </p>
          <Link to="/forgot-password" className="inline-block text-sm text-brand-accent hover:underline">
            Request a new link
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Choose a new password">
        <div className="space-y-4">
          <p role="status" className="rounded-[var(--radius-control)] bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            Your password has been changed.
          </p>
          <Link
            to="/login"
            className="inline-block rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
          >
            Sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        <FormField
          label="New password"
          id="reset-new"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <FormField
          label="Confirm new password"
          id="reset-confirm"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        {error && (
          <p role="alert" className="rounded-[var(--radius-control)] bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
        {linkDead && (
          <Link to="/forgot-password" className="inline-block text-sm text-brand-accent hover:underline">
            Request a new link
          </Link>
        )}

        <Button type="submit" loading={submitting} fullWidth>
          {submitting ? 'Saving…' : 'Set new password'}
        </Button>
      </form>
    </AuthLayout>
  );
}