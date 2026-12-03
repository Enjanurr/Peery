import { Trash2, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import type { StudentSummary, Team } from '../types/project.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';
import SelectField from './SelectField.tsx';

interface TeamPanelProps {
  team: Team;
  availableStudents: StudentSummary[];
  busy: boolean;
  onAddMember: (teamId: number, studentId: number) => void;
  onRemoveMember: (teamId: number, studentId: number) => void;
  onDeleteTeam: (teamId: number) => void;
}

function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TeamPanel({
  team,
  availableStudents,
  busy,
  onAddMember,
  onRemoveMember,
  onDeleteTeam,
}: TeamPanelProps) {
  const [selected, setSelected] = useState<string>('');

  const handleAdd = (): void => {
    if (!selected) return;
    onAddMember(team.id, Number(selected));
    setSelected('');
  };

  const count = team.members.length;

  return (
    <Card as="section" padding="md" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-medium text-text-primary">{team.name}</h3>
          <p className="text-xs text-text-muted">
            {count} {count === 1 ? 'student' : 'students'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onDeleteTeam(team.id)}
          disabled={busy}
          aria-label={`Delete team ${team.name}`}
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-border-subtle bg-surface-card text-text-muted transition hover:border-status-danger/40 hover:bg-status-danger-soft hover:text-status-danger-ink focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {count === 0 ? (
        <p className="rounded-[var(--radius-control)] border border-dashed border-border-subtle bg-surface-base px-3 py-4 text-center text-sm text-text-muted">
          No members yet. Add a student below.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {team.members.map((member) => (
            <li
              key={member.id}
              className="inline-flex max-w-full items-center gap-2 rounded-[var(--radius-control)] bg-surface-base py-1.5 pl-2 pr-1.5 text-sm"
              title={`${member.fullName} · ${member.email}`}
            >
              <span
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand-ink"
                aria-hidden="true"
              >
                {initialsOf(member.fullName)}
              </span>
              <span className="min-w-0 truncate text-text-primary">{member.fullName}</span>
              <button
                type="button"
                onClick={() => onRemoveMember(team.id, member.id)}
                disabled={busy}
                aria-label={`Remove ${member.fullName}`}
                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted transition hover:bg-status-danger-soft hover:text-status-danger-ink focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2 border-t border-border-muted pt-4">
        <div className="min-w-0 flex-1">
          <SelectField
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={busy || availableStudents.length === 0}
            aria-label={`Add a student to ${team.name}`}
            className="text-sm"
          >
            <option value="">
              {availableStudents.length === 0 ? 'No unassigned students' : 'Select a student…'}
            </option>
            {availableStudents.map((student) => (
              <option key={student.id} value={student.id}>
                {student.fullName} ({student.email})
              </option>
            ))}
          </SelectField>
        </div>
        <Button onClick={handleAdd} disabled={busy || !selected} className="shrink-0">
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </div>
    </Card>
  );
}
