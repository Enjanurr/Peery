import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getProfile } from '../api/profileApi.ts';
import Card from '../components/Card.tsx';
import ChangePasswordForm from '../components/ChangePasswordForm.tsx';
import ErrorAlert from '../components/ErrorAlert.tsx';
import ProfileForm from '../components/ProfileForm.tsx';
import { useAsyncData } from '../hooks/useAsyncData.ts';
import DashboardLayout from '../layouts/DashboardLayout.tsx';
import { homePathFor } from '../utils/roles.ts';

function ProfileSkeleton() {
  return (
    <div aria-busy="true" className="mt-6 grid gap-6 lg:grid-cols-2">
      <span className="sr-only">Loading your profile…</span>
      {[0, 1].map((idx) => (
        <Card key={idx} padding="md" className="space-y-5">
          <div className="space-y-2">
            <div className="h-5 w-36 animate-pulse rounded bg-surface-elevated" />
            <div className="h-4 w-56 animate-pulse rounded bg-surface-elevated" />
          </div>
          <div className="space-y-4">
            {[0, 1, 2].map((field) => (
              <div key={field} className="space-y-2">
                <div className="h-4 w-28 animate-pulse rounded bg-surface-elevated" />
                <div className="h-12 w-full animate-pulse rounded-[var(--radius-control)] bg-surface-elevated" />
              </div>
            ))}
          </div>
          <div className="h-11 w-36 animate-pulse rounded-[var(--radius-control)] bg-surface-elevated" />
        </Card>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const { data, loading, error, reload } = useAsyncData(getProfile, [], {
    cacheKey: 'profile',
  });

  if (loading && !data) {
    return (
      <DashboardLayout
        title="My profile"
        subtitle="Manage your account details and password."
        breadcrumb="Account  /  Profile"
      >
        <ProfileSkeleton />
      </DashboardLayout>
    );
  }

  if (!data) {
    return (
      <DashboardLayout
        title="My profile"
        subtitle="Manage your account details and password."
        breadcrumb="Account  /  Profile"
      >
        <ErrorAlert message={error || 'Could not load your profile.'} onRetry={reload} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="My profile"
      subtitle="Manage your account details and password."
      breadcrumb="Account  /  Profile"
      headerAction={
        <Link
          to={homePathFor(data.role)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-card px-3.5 py-2 text-sm font-semibold text-text-primary transition hover:bg-surface-base"
        >
          <ArrowLeft className="h-4 w-4 text-text-muted" aria-hidden="true" />
          Back to overview
        </Link>
      }
    >
      {error && <ErrorAlert message={error} onRetry={reload} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ProfileForm profile={data} />
        <ChangePasswordForm />
      </div>
    </DashboardLayout>
  );
}