import { useProfileForm } from '../hooks/useProfileForm.ts';
import type { Profile } from '../types/profile.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import FormField from './FormField.tsx';

interface ProfileFormProps {
  profile: Profile;
}

export default function ProfileForm({ profile }: ProfileFormProps) {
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
        className="space-y-4"
        noValidate
      >
        <div>
          <h2 className="text-lg font-semibold">Account details</h2>
          <p className="text-sm text-text-muted">
            Signed in as {profile.role === 'STUDENT' ? 'a student' : 'an instructor'}.
          </p>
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
            label="Email"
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
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
              />
              <FormField
                label="Program / course (optional)"
                id="profile-program"
                value={program}
                onChange={(e) => setProgram(e.target.value)}
              />
            </>
          ) : (
            <>
              <div>
                <FormField
                  label="Instructor / employee code (optional)"
                  id="profile-employeeCode"
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                />
                <p className="mt-1 text-xs text-text-muted">
                  Your own staff ID. This is separate from the registration invite code, which is never shown here.
                </p>
              </div>
              <FormField
                label="Department (optional)"
                id="profile-department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </>
          )}

          {emailChanged && !reauthPending && (
            <div className="rounded-[var(--radius-control)] bg-amber-500/10 p-3">
              <p className="mb-2 text-sm text-amber-300">
                Changing your email signs you out. Confirm it's you by entering your current password.
              </p>
              <FormField
                label="Current password"
                id="profile-currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
          )}
        </fieldset>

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

        <div className="flex flex-wrap items-center gap-2">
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