import {
  FolderKanban,
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  User as UserIcon,
  Users,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PeeryBrand from '../components/PeeryBrand.tsx';
import ThemeToggle from '../components/ThemeToggle.tsx';
import { useAuth } from '../hooks/useAuth.ts';
import { ROLES, homePathFor } from '../utils/roles.ts';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  breadcrumb?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

const SIDEBAR_COLLAPSED_KEY = 'peery_sidebar_collapsed';
const SIDEBAR_WIDTH_KEY = 'peery_sidebar_width';
const DEFAULT_SIDEBAR_WIDTH = 240;
const COLLAPSED_SIDEBAR_WIDTH = 72;
const MIN_SIDEBAR_WIDTH = 180;
const MAX_SIDEBAR_WIDTH = 340;

function clampSidebarWidth(width: number): number {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
}

function readStoredCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function readStoredWidth(): number {
  try {
    const parsed = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (Number.isFinite(parsed) && parsed >= MIN_SIDEBAR_WIDTH && parsed <= MAX_SIDEBAR_WIDTH) {
      return Math.round(parsed);
    }
  } catch {
    // Ignore storage failures.
  }
  return DEFAULT_SIDEBAR_WIDTH;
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

  const [collapsed, setCollapsed] = useState<boolean>(readStoredCollapsed);
  const [sidebarWidth, setSidebarWidth] = useState<number>(readStoredWidth);
  const [dragging, setDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; width: number }>({ x: 0, width: DEFAULT_SIDEBAR_WIDTH });

  useEffect(() => {
    if (!dragging) return;
    document.body.style.userSelect = 'none';
    const handleMove = (e: PointerEvent): void => {
      const next = clampSidebarWidth(dragStartRef.current.width + (e.clientX - dragStartRef.current.x));
      setSidebarWidth(next);
    };
    const handleUp = (): void => {
      setDragging(false);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragging]);

  useEffect(() => {
    if (dragging) return;
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage failures.
    }
  }, [sidebarWidth, dragging]);

  const toggleCollapsed = (): void => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  };

  const handleResizeStart = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (collapsed) return;
    e.preventDefault();
    dragStartRef.current = { x: e.clientX, width: sidebarWidth };
    setDragging(true);
  };

  const handleResizeReset = (): void => {
    setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(DEFAULT_SIDEBAR_WIDTH));
    } catch {
      // Ignore storage failures.
    }
  };

  const handleLogout = (): void => {
    logout();
    navigate('/login', { replace: true });
  };

  // Routes are guarded, so this only happens for a frame during logout.
  if (!user) return null;

  const isInstructor = user.role === ROLES.INSTRUCTOR;
  const homePath = homePathFor(user.role);
  const projectsPath = isInstructor ? '/instructor/projects' : '/student/projects';
  const teamsPath = isInstructor ? '/instructor/teams' : '/student/teams';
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
      label: 'Teams',
      to: teamsPath,
      icon: Users,
      active: pathname === teamsPath || pathname.startsWith(`${teamsPath}/`),
    },
    {
      label: 'Profile',
      to: '/profile',
      icon: UserIcon,
      active: pathname === '/profile',
    },
  ];

  const crumbText = breadcrumb ?? `${workspaceLabel}  /  ${title}`;
  const effectiveWidth = collapsed ? COLLAPSED_SIDEBAR_WIDTH : sidebarWidth;

  return (
    <div className="flex min-h-screen bg-surface-base text-text-primary">
      {/* Collapsible & adjustable desktop sidebar */}
      <aside
        style={{ width: `${effectiveWidth}px` }}
        className={`relative hidden shrink-0 flex-col justify-between border-r border-border-subtle bg-surface-card md:flex ${
          collapsed ? 'px-3 py-5' : 'p-6'
        } ${dragging ? '' : 'transition-[width] duration-150 ease-out'}`}
      >
        <div className="space-y-8">
          <div className={collapsed ? 'flex flex-col items-center gap-3' : 'space-y-4'}>
            <div className={`flex items-center ${collapsed ? 'flex-col gap-3' : 'justify-between gap-2'}`}>
              <Link
                to={homePath}
                title="Peery home"
                className="inline-flex items-center focus:outline-none"
              >
                <PeeryBrand tone="dark" compact={collapsed} />
              </Link>
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-expanded={!collapsed}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-text-muted transition hover:bg-surface-base hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-brand/30"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {!collapsed && (
              <p className="truncate text-sm font-semibold text-text-primary">
                {isInstructor ? 'Instructor Workspace' : 'Student Workspace'}
              </p>
            )}
          </div>

          <nav aria-label="Workspace navigation" className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  aria-current={item.active ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center rounded-[var(--radius-control)] py-2.5 text-sm transition ${
                    collapsed ? 'justify-center px-2' : 'gap-3 px-3'
                  } ${
                    item.active
                      ? 'bg-brand-soft font-semibold text-brand-ink'
                      : 'font-normal text-text-muted hover:bg-surface-base hover:text-text-primary'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${item.active ? 'text-brand-ink' : 'text-text-muted'}`}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? 'Log out' : undefined}
          aria-label={collapsed ? 'Log out' : undefined}
          className={`flex min-h-[44px] w-full cursor-pointer items-center rounded-[var(--radius-control)] py-2 text-sm font-medium text-text-muted transition hover:bg-surface-base hover:text-text-primary ${
            collapsed ? 'justify-center px-2' : 'gap-3 px-3'
          }`}
        >
          <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">Log out</span>}
        </button>

        {/* Drag-to-resize handle when expanded */}
        {!collapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            aria-valuemin={MIN_SIDEBAR_WIDTH}
            aria-valuemax={MAX_SIDEBAR_WIDTH}
            aria-valuenow={sidebarWidth}
            title="Drag to resize sidebar (double-click to reset)"
            onPointerDown={handleResizeStart}
            onDoubleClick={handleResizeReset}
            className="group absolute inset-y-0 right-0 z-10 w-1.5 cursor-col-resize touch-none"
          >
            <span className="block h-full w-full transition-colors group-hover:bg-brand/40" />
          </div>
        )}
      </aside>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar (Desktop breadcrumb + Theme + Account; Mobile brand + Theme + Account) */}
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
              <ThemeToggle />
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

      {/* Mobile bottom tab navigation */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface-card md:hidden"
      >
        <div className="grid grid-cols-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-medium transition ${
                  item.active ? 'text-brand' : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
