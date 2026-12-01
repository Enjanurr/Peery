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
    <AuthLayout title="Reset your password">
      {message ? (
        <div className="space-y-4">
          <p role="status" className="rounded-[var(--radius-control)] bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            {message}
          </p>
          <p className="text-sm text-text-muted">The link works once and expires in 30 minutes.</p>
          <Link to="/login" className="inline-block text-sm text-brand-accent hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <p className="text-sm text-text-muted">
            Enter the email you registered with and we'll send you a link to choose a new password.
          </p>
          <FormField
            label="Email"
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {error && (
            <p role="alert" className="rounded-[var(--radius-control)] bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <Button type="submit" loading={submitting} fullWidth>
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>

          <p className="text-center text-sm text-text-muted">
            <Link to="/login" className="text-brand-accent hover:underline">
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}