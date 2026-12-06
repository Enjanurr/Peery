import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../api/profileApi.ts';
import AuthLayout from '../components/AuthLayout.tsx';
import Button from '../components/Button.tsx';
import FormField from '../components/FormField.tsx';
import { getProfileErrorMessage } from '../utils/profileErrors.ts';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setError('');

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const result = await forgotPassword(email.trim());
      setMessage(result.message);
    } catch (err) {
      setError(getProfileErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      title="Reset your password."
      subtitle="Enter the email you registered with and we'll send you a link to choose a new password."
      footer={
        <p className="text-center text-sm text-text-muted">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-medium text-brand hover:text-brand-hover hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
          </Link>
        </p>
      }
    >
      {message ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-status-success/30 bg-status-success-soft px-3.5 py-3 text-sm text-status-success-ink"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
          <p className="text-sm text-text-muted">The link works once and expires in 30 minutes.</p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
          <FormField
            label="University email"
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {error && (
            <p
              role="alert"
              className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
            >
              {error}
            </p>
          )}

          <Button type="submit" loading={submitting} fullWidth>
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}