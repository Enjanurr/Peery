import { useCallback, useState } from 'react';
import { changePassword } from '../api/profileApi.ts';
import { getProfileErrorMessage, passwordProblem } from '../utils/profileErrors.ts';

/**
 * Headless state & validation controller for the signed-in change-password form.
 * Mirrors backend password byte-length and distinctness rules.
 */
export function useChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const validate = useCallback((): string => {
    if (!currentPassword) return 'Enter your current password';
    const problem = passwordProblem(newPassword);
    if (problem) return problem;
    if (newPassword === currentPassword) {
      return 'The new password must be different from the current one';
    }
    if (newPassword !== confirmPassword) return 'Passwords do not match';
    return '';
  }, [currentPassword, newPassword, confirmPassword]);

  const submit = useCallback(async (): Promise<void> => {
    if (saving) return;
    setSuccess('');

    const problem = validate();
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password changed. Other devices stay signed in until their session expires.');
    } catch (err) {
      setError(getProfileErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }, [saving, validate, currentPassword, newPassword]);

  return {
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
  };
}
