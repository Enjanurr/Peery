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

  return (
    <Card as="section" padding="sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 truncate font-semibold">
          {team.name}{' '}
          <span className="text-sm font-normal text-text-muted">({team.members.length} members)</span>
        </h3>
        <button
          type="button"
          onClick={() => onDeleteTeam(team.id)}
          disabled={busy}
          aria-label={`Delete team ${team.name}`}
          className="shrink-0 rounded-[var(--radius-control)] p-1.5 text-text-muted hover:bg-surface-elevated hover:text-rose-400 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {team.members.length === 0 ? (
        <p className="mt-3 text-sm text-text-muted">No members yet.</p>
      ) : (
        <ul className="mt-3 space-y-1">
          {team.members.map((member) => (
            <li
              key={member.id}
              className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] bg-surface-base px-3 py-2 text-sm"
            >
              <span className="min-w-0 truncate" title={`${member.fullName} · ${member.email}`}>
                {member.fullName} <span className="text-text-muted">· {member.email}</span>
              </span>
              <button
                type="button"
                onClick={() => onRemoveMember(team.id, member.id)}
                disabled={busy}
                aria-label={`Remove ${member.fullName}`}
                className="shrink-0 rounded p-1 text-text-muted hover:text-rose-400 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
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
        <Button size="sm" onClick={handleAdd} disabled={busy || !selected} className="shrink-0">
          <UserPlus className="h-4 w-4" />
          Add
        </Button>
      </div>
    </Card>
  );
}