import { MessageCircle } from 'lucide-react';

interface CommentListProps {
  comments: string[];
  heading?: string;
}

/** Comments are rendered as plain text (React escapes them) and carry no names or dates. */
export default function CommentList({ comments, heading = 'Written feedback' }: CommentListProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <h2 className="text-lg font-semibold text-text-primary">{heading}</h2>
        <p className="text-xs text-text-muted">
          Shown without names or dates, in alphabetical order.
        </p>
      </div>

      {comments.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-5 text-sm text-text-muted">
          No written feedback was left.
        </div>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment, index) => (
            <li
              key={`${index}-${comment.slice(0, 24)}`}
              className="rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-5"
            >
              <div className="mb-2.5 flex items-center gap-2">
                <MessageCircle className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="text-[13px] font-semibold text-text-primary">
                  Anonymous teammate
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-muted">
                {comment}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}