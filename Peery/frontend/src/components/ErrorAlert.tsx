import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button.tsx';

interface ErrorAlertProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export default function ErrorAlert({ message, onRetry, className = 'mt-4' }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-status-danger/30 bg-status-danger-soft px-4 py-3 text-sm text-status-danger-ink ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" aria-hidden="true" />
        <span className="font-medium">{message}</span>
      </div>
      {onRetry && (
        <Button variant="primary" size="sm" onClick={onRetry} className="shrink-0">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </div>
  );
}
