import { RefreshCw, WifiOff } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.ts';
import type { Role } from '../types/auth.ts';
import { homePathFor } from '../utils/roles.ts';

interface ProtectedRouteProps {
  /** Omit to allow any signed-in user. */
  allowedRoles?: Role[];
}

export function SessionRecoveryView({
  message,
  onRetry,
  onSignOut,
}: {
  message: string;
  onRetry: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-base px-4 text-text-primary">
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-6 text-center shadow-lg">
        <WifiOff className="mx-auto h-9 w-9 text-status-warning" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold">Unable to restore your session</h1>
        <p role="alert" className="mt-2 text-sm text-text-secondary">
          {message}
        </p>
        <p className="mt-1 text-xs text-text-muted">
          Your sign-in session is still saved locally. Retry once the server is reachable.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-hover"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="cursor-pointer rounded-[var(--radius-control)] border border-border-subtle bg-surface-elevated px-4 py-2 text-sm font-medium text-text-primary transition hover:bg-surface-base"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Route guard. Usage:
 *   <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}> ...child routes... </Route>
 */
export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, loading, sessionError, retrySession, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-base text-text-muted">Loading…</div>
    );
  }

  if (!user && sessionError) {
    return <SessionRecoveryView message={sessionError} onRetry={retrySession} onSignOut={logout} />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Signed in but wrong role: send them to their own home instead of a dead end.
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  return <Outlet />;
}