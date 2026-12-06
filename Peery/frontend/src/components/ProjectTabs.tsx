import { Link } from 'react-router-dom';

export type ProjectTab = 'overview' | 'results' | 'attribution' | 'grades' | 'reports';

interface ProjectTabsProps {
  projectId: number;
  active: ProjectTab;
  openReportCount?: number;
}

/** Project-scoped sub-navigation (backend scopes teams, results, attribution, grades and reports per project). */
export default function ProjectTabs({ projectId, active, openReportCount }: ProjectTabsProps) {
  const tabs: Array<{ key: ProjectTab; label: string; to: string; badge?: number }> = [
    { key: 'overview', label: 'Project & teams', to: `/instructor/projects/${projectId}` },
    { key: 'results', label: 'Results', to: `/instructor/projects/${projectId}/results` },
    { key: 'attribution', label: 'Attribution', to: `/instructor/projects/${projectId}/attribution` },
    { key: 'grades', label: 'Grades', to: `/instructor/projects/${projectId}/grades` },
    {
      key: 'reports',
      label: 'Reports',
      to: `/instructor/projects/${projectId}/reports`,
      badge: openReportCount && openReportCount > 0 ? openReportCount : undefined,
    },
  ];

  return (
    <nav
      aria-label="Project sections"
      className="mt-6 flex gap-1 overflow-x-auto rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-1"
    >
      {tabs.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Link
            key={tab.key}
            to={tab.to}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-[var(--radius-control)] px-4 py-2 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand/30 ${
              isActive
                ? 'bg-brand-soft font-semibold text-brand-ink'
                : 'font-normal text-text-muted hover:bg-surface-base hover:text-text-primary'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-status-danger-soft px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-status-danger-ink">
                {tab.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
