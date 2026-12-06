import { useCallback, useEffect, useRef, useState } from 'react';
import { TOKEN_KEY } from '../api/axiosClient.ts';
import { updateProfile } from '../api/profileApi.ts';
import type { Profile, UpdateProfilePayload } from '../types/profile.ts';
import { setCached } from '../utils/apiCache.ts';
import { getProfileErrorMessage } from '../utils/profileErrors.ts';
import { useAuth } from './useAuth.ts';

/**
 * Headless profile-edit controller.
 * Handles role-scoped payload shaping, email-change reauth lockout + token clearing,
 * and in-place AuthContext user refresh on name edits (no hard page reload).
 */
export function useProfileForm(profile: Profile) {
  const { logout, refreshUser } = useAuth();
  const isStudent = profile.role === 'STUDENT';

  const [fullName, setFullName] = useState<string>(profile.fullName);
  const [email, setEmail] = useState<string>(profile.email);
  const [studentNumber, setStudentNumber] = useState<string>(profile.studentNumber ?? '');
  const [program, setProgram] = useState<string>(profile.program ?? '');
  const [employeeCode, setEmployeeCode] = useState<string>(profile.employeeCode ?? '');
  const [department, setDepartment] = useState<string>(profile.department ?? '');
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [reauthPending, setReauthPending] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const emailChanged = email.trim().toLowerCase() !== profile.email;
  const formLocked = saving || reauthPending;

  const validate = useCallback((): string => {
    if (!fullName.trim()) return 'Full name is required';
    if (fullName.trim().length > 100) return 'Full name must be at most 100 characters';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter a valid email address';
    if (emailChanged && !currentPassword) return 'Enter your current password to change your email';
    return '';
  }, [fullName, email, emailChanged, currentPassword]);

  const submit = useCallback(async (): Promise<void> => {
    if (formLocked) return;
    setSuccess('');

    const problem = validate();
    setError(problem);
    if (problem) return;

    const payload: UpdateProfilePayload = {
      fullName: fullName.trim(),
      email: email.trim(),
      ...(isStudent
        ? { studentNumber: studentNumber.trim(), program: program.trim() }
        : { employeeCode: employeeCode.trim(), department: department.trim() }),
      ...(emailChanged ? { currentPassword } : {}),
    };

    setSaving(true);
    try {
      const result = await updateProfile(payload);

      if (result.reauthRequired) {
        // Immediately discard the invalidated JWT and lock the form while signing out.
        localStorage.removeItem(TOKEN_KEY);
        setReauthPending(true);
        setCurrentPassword('');
        setSuccess(
          'Email updated. For your security you will be signed out now. Sign in again with your new email.',
        );
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          logout();
        }, 2500);
      } else {
        setCached('profile', result.profile);
        setSuccess('Profile saved.');
        setCurrentPassword('');
        if (payload.fullName !== profile.fullName) {
          // Sync header/dashboard name cleanly via AuthContext without a jarring page reload.
          await refreshUser().catch(() => undefined);
        }
      }
    } catch (err) {
      setError(getProfileErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }, [
    formLocked,
    validate,
    fullName,
    email,
    isStudent,
    studentNumber,
    program,
    employeeCode,
    department,
    emailChanged,
    currentPassword,
    profile.fullName,
    logout,
    refreshUser,
  ]);

  return {
    isStudent,
    fullName,
    setFullName,
    email,
    setEmail,
    studentNumber,
    setStudentNumber,
    program,
    setProgram,
    employeeCode,
    setEmployeeCode,
    department,
    setDepartment,
    currentPassword,
    setCurrentPassword,
    emailChanged,
    formLocked,
    saving,
    reauthPending,
    error,
    success,
    submit,
    signInNow: logout,
  };
}
