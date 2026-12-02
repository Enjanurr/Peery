import { useChangePasswordForm } from '../hooks/useChangePasswordForm.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import FormField from './FormField.tsx';

export default function ChangePasswordForm() {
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
        className="space-y-4"
        noValidate
      >
        <div>
          <h2 className="text-lg font-semibold">Change password</h2>
          <p className="text-sm text-text-muted">Use 8 or more characters.</p>
        </div>

        <FormField
          label="Current password"
          id="cp-current"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
        <FormField
          label="New password"
          id="cp-new"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <FormField
          label="Confirm new password"
          id="cp-confirm"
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
        {success && (
          <p role="status" className="rounded-[var(--radius-control)] bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
            {success}
          </p>
        )}

        <Button type="submit" loading={saving}>
          {saving ? 'Changing…' : 'Change password'}
        </Button>
      </form>
    </Card>
  );
}