import { GraduationCap, LogOut, User as UserIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.ts';
import { homePathFor } from '../utils/roles.ts';

interface DashboardLayoutProps {
  title: string;
  children: ReactNode;
}

export default function DashboardLayout({ title, children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (): void => {
    logout();
    navigate('/login', { replace: true });
  };

  // Routes are guarded, so this only happens for a frame during logout.
  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="border-b border-slate-800 bg-slate-800/60">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link
            to={homePathFor(user.role)}
            className="flex shrink-0 items-center gap-2 font-semibold text-slate-100 hover:text-white"
          >
            <GraduationCap className="h-5 w-5 text-indigo-400" />
            Peery
          </Link>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
            <span className="max-w-[140px] truncate text-slate-300 sm:max-w-[220px]" title={user.fullName}>
              {user.fullName}
            </span>
            <span className="shrink-0 rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-300">
              {user.role}
            </span>
            <Link
              to="/profile"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              Profile
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {children}
      </main>
    </div>
  );
}