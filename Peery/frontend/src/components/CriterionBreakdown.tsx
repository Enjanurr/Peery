import type { CriterionResult } from '../types/results.ts';
import ScoreBar from './ScoreBar.tsx';

interface CriterionBreakdownProps {
  criteria: CriterionResult[];
}

export default function CriterionBreakdown({ criteria }: CriterionBreakdownProps) {
  if (criteria.length === 0) {
    return <p className="text-sm text-text-muted">No criteria have been scored yet.</p>;
  }

  const allOneToFive = criteria.every((c) => c.minScore === 1 && c.maxScore === 5);
  const allOneToTen = criteria.every((c) => c.minScore === 1 && c.maxScore === 10);

  return (
    <div className="space-y-4">
      {criteria.map((criterion) => (
        <ScoreBar
          key={criterion.criterionId}
          label={criterion.criterionName}
          average={criterion.average}
          max={criterion.maxScore}
        />
      ))}
      {allOneToTen && (
        <p className="pt-1 text-xs text-text-muted">1 = Needs improvement · 10 = Excellent</p>
      )}
      {allOneToFive && (
        <p className="pt-1 text-xs text-text-muted">1 = Needs improvement · 5 = Excellent</p>
      )}
    </div>
  );
}