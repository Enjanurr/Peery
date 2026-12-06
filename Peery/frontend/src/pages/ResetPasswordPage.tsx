import { ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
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
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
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
      <AuthLayout
        eyebrow="ACCOUNT RECOVERY"
        title="Choose a new password."
        subtitle="Open the reset link from your email to continue."
      >
        <div className="space-y-4">
          <p
            role="alert"
            className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
          >
            This reset link is missing its token. Open the link from your email again, or request a new one.
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover hover:underline"
          >
            Request a new link →
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout
        eyebrow="ACCOUNT RECOVERY"
        title="Password updated."
        subtitle="You can now sign in with your new password."
      >
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-status-success/30 bg-status-success-soft px-3.5 py-3 text-sm text-status-success-ink"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Your password has been changed.</span>
          </div>
          <Link
            to="/login"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-brand bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:border-brand-hover hover:bg-brand-hover focus:outline-none focus:ring-2 focus:ring-brand/30"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            Sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      title="Choose a new password."
      subtitle="Create a new password for your Peery account."
      footer={
        <p className="text-center text-sm text-text-muted">
          Remembered your password?{' '}
          <Link to="/login" className="font-medium text-brand hover:text-brand-hover hover:underline">
            Sign in →
          </Link>
        </p>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
        <FormField
          label="New password"
          id="reset-new"
          type={showNewPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Create a new password"
          helperText="Use 8–72 characters."
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          rightAdornment={
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
              aria-pressed={showNewPassword}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
            >
              {showNewPassword ? (
                <Eye className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          }
        />

        <FormField
          label="Confirm new password"
          id="reset-confirm"
          type={showConfirmPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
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

        {error && (
          <div
            role="alert"
            className="space-y-2 rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
          >
            <p>{error}</p>
            {linkDead && (
              <Link
                to="/forgot-password"
                className="inline-block font-medium text-brand hover:text-brand-hover hover:underline"
              >
                Request a new link →
              </Link>
            )}
          </div>
        )}

        <Button type="submit" loading={submitting} fullWidth>
          {submitting ? 'Saving…' : 'Set new password'}
        </Button>
      </form>
    </AuthLayout>
  );
}