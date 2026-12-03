import { AlertTriangle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useProfileForm } from '../hooks/useProfileForm.ts';
import type { Profile } from '../types/profile.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import FormField from './FormField.tsx';
import { Badge } from './StatusBadge.tsx';

interface ProfileFormProps {
  profile: Profile;
}

export default function ProfileForm({ profile }: ProfileFormProps) {
  const [showCurrentPassword, setShowCurrentPassword] = useState<boolean>(false);

  const {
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
    signInNow,
  } = useProfileForm(profile);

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
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-muted pb-4">
          <div className="space-y-0.5">
            <h2 className="text-lg font-bold text-text-primary">Account details</h2>
            <p className="text-sm text-text-muted">
              Update your name, university email, and academic information.
            </p>
          </div>
          <Badge tone={isStudent ? 'finalized' : 'neutral'}>
            {isStudent ? 'Student' : 'Instructor'}
          </Badge>
        </div>

        <fieldset disabled={formLocked} className="space-y-4 disabled:opacity-60">
          <FormField
            label="Full name"
            id="profile-fullName"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <FormField
            label="University email"
            id="profile-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {isStudent ? (
            <>
              <FormField
                label="Student number (optional)"
                id="profile-studentNumber"
                placeholder="e.g. 2026-01482"
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
              />
              <FormField
                label="Program / course (optional)"
                id="profile-program"
                placeholder="e.g. BS Computer Science"
                value={program}
                onChange={(e) => setProgram(e.target.value)}
              />
            </>
          ) : (
            <>
              <FormField
                label="Instructor / employee code (optional)"
                id="profile-employeeCode"
                placeholder="e.g. FAC-042"
                helperText="Your own staff ID. This is separate from the registration invite code, which is never shown here."
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
              />
              <FormField
                label="Department (optional)"
                id="profile-department"
                placeholder="e.g. Computer Studies"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </>
          )}

          {emailChanged && !reauthPending && (
            <div className="space-y-3 rounded-[var(--radius-control)] border border-status-warning/30 bg-status-warning-soft p-4">
              <div className="flex items-start gap-2.5 text-sm text-status-warning-ink">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  Changing your email signs you out. Confirm it's you by entering your current password.
                </p>
              </div>
              <FormField
                label="Current password"
                id="profile-currentPassword"
                type={showCurrentPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                rightAdornment={
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                    aria-pressed={showCurrentPassword}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
                  >
                    {showCurrentPassword ? (
                      <Eye className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                }
              />
            </div>
          )}
        </fieldset>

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

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <Button type="submit" loading={formLocked}>
            {reauthPending ? 'Signing out…' : saving ? 'Saving…' : 'Save changes'}
          </Button>
          {reauthPending && (
            <Button variant="secondary" size="sm" onClick={signInNow}>
              Sign in now
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}