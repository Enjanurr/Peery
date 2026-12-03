import { FolderKanban, LayoutGrid, LogOut, User as UserIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PeeryBrand from '../components/PeeryBrand.tsx';
import { useAuth } from '../hooks/useAuth.ts';
import { ROLES, homePathFor } from '../utils/roles.ts';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  breadcrumb?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function DashboardLayout({
  title,
  subtitle,
  breadcrumb,
  headerAction,
  children,
}: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = (): void => {
    logout();
    navigate('/login', { replace: true });
  };

  // Routes are guarded, so this only happens for a frame during logout.
  if (!user) return null;

  const isInstructor = user.role === ROLES.INSTRUCTOR;
  const homePath = homePathFor(user.role);
  const projectsPath = isInstructor ? '/instructor/projects' : '/student/projects';
  const workspaceLabel = isInstructor ? 'Instructor workspace' : 'Student workspace';
  const initials = initialsOf(user.fullName);

  const navItems = [
    {
      label: 'Overview',
      to: homePath,
      icon: LayoutGrid,
      active: pathname === homePath,
    },
    {
      label: isInstructor ? 'Projects' : 'Evaluations',
      to: projectsPath,
      icon: FolderKanban,
      active: pathname === projectsPath || pathname.startsWith(`${projectsPath}/`),
    },
    {
      label: 'Profile',
      to: '/profile',
      icon: UserIcon,
      active: pathname === '/profile',
    },
  ];

  const crumbText = breadcrumb ?? `${workspaceLabel}  /  ${title}`;

  return (
    <div className="flex min-h-screen bg-surface-base text-text-primary">
      {/* Desktop sidebar (240px per Figma) */}
      <aside className="hidden w-[240px] shrink-0 flex-col justify-between border-r border-border-subtle bg-surface-card p-6 md:flex">
        <div className="space-y-8">
          <div className="space-y-4">
            <Link to={homePath} className="inline-flex items-center focus:outline-none">
              <PeeryBrand tone="dark" />
            </Link>
            <p className="text-sm font-semibold text-text-primary">
              {isInstructor ? 'Instructor Workspace' : 'Student Workspace'}
            </p>
          </div>

          <nav aria-label="Workspace navigation" className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={item.active ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm transition ${
                    item.active
                      ? 'bg-brand-soft font-semibold text-brand-ink'
                      : 'font-normal text-text-muted hover:bg-surface-base hover:text-text-primary'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${item.active ? 'text-brand-ink' : 'text-text-muted'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-text-muted transition hover:bg-surface-base hover:text-text-primary"
        >
          <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>Log out</span>
        </button>
      </aside>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (Desktop breadcrumb + Account; Mobile brand + Account) */}
        <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface-card">
          <div className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3 md:min-h-[76px] md:px-8 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <Link to={homePath} className="inline-flex items-center md:hidden">
                <PeeryBrand tone="dark" size="sm" />
              </Link>
              <p className="hidden truncate text-sm text-text-muted md:block" title={crumbText}>
                {crumbText}
              </p>
            </div>

            <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
              <Link
                to="/profile"
                className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-control)] px-2 py-1 transition hover:bg-surface-base"
                title={user.fullName}
              >
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand-ink">
                  {initials}
                </span>
                <span className="hidden max-w-[160px] truncate text-sm font-medium text-text-primary sm:inline lg:max-w-[220px]">
                  {user.fullName}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-control)] px-2.5 py-2 text-sm font-medium text-text-muted transition hover:bg-surface-base hover:text-text-primary md:hidden"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Log out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 md:px-8 md:pb-10 lg:px-10 lg:py-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-text-primary sm:text-[32px] sm:leading-[1.25]">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
            </div>
            {headerAction && <div className="shrink-0">{headerAction}</div>}
          </div>
          {children}
        </main>
      </div>

      {/* Mobile bottom tab navigation (matches Figma 390px frames) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface-card md:hidden"
      >
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-medium transition ${
                  item.active ? 'text-brand' : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}