import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useChangePasswordForm } from '../hooks/useChangePasswordForm.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import FormField from './FormField.tsx';

export default function ChangePasswordForm() {
  const [showCurrent, setShowCurrent] = useState<boolean>(false);
  const [showNew, setShowNew] = useState<boolean>(false);
  const [showConfirm, setShowConfirm] = useState<boolean>(false);

  const {
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    success,
    saving,
    submit,
  } = useChangePasswordForm();

  return (
    <Card padding="md">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="space-y-5"
        noValidate
      >
        <div className="space-y-0.5 border-b border-border-muted pb-4">
          <h2 className="text-lg font-bold text-text-primary">Change password</h2>
          <p className="text-sm text-text-muted">
            Keep your account secure by using a strong password.
          </p>
        </div>

        <div className="space-y-4">
          <FormField
            label="Current password"
            id="cp-current"
            type={showCurrent ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowCurrent((prev) => !prev)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                aria-pressed={showCurrent}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              >
                {showCurrent ? (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            }
          />

          <FormField
            label="New password"
            id="cp-new"
            type={showNew ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create a new password"
            helperText="Use 8–72 characters."
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                aria-pressed={showNew}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              >
                {showNew ? (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            }
          />

          <FormField
            label="Confirm new password"
            id="cp-confirm"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            rightAdornment={
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirm}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              >
                {showConfirm ? (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            }
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-[var(--radius-control)] border border-status-danger/30 bg-status-danger-soft px-3.5 py-2.5 text-sm text-status-danger-ink"
          >
            {error}
          </p>
        )}
        {success && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border border-status-success/30 bg-status-success-soft px-3.5 py-2.5 text-sm text-status-success-ink"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <div className="pt-1">
          <Button type="submit" loading={saving}>
            {saving ? 'Changing…' : 'Change password'}
          </Button>
        </div>
      </form>
    </Card>
  );
}