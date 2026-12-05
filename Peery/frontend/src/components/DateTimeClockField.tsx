import { Clock } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

interface DateTimeClockFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}

type ClockMode = 'hour' | 'minute';
type Meridiem = 'AM' | 'PM';

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTES_MARKERS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const;
const PRESETS: ReadonlyArray<{ label: string; hour24: number; minute: number }> = [
  { label: '9:00 AM', hour24: 9, minute: 0 },
  { label: '12:00 PM', hour24: 12, minute: 0 },
  { label: '5:00 PM', hour24: 17, minute: 0 },
  { label: '11:59 PM', hour24: 23, minute: 59 },
];

const DIAL_SIZE = 224;
const DIAL_CENTER = DIAL_SIZE / 2;
const LABEL_RADIUS = 84;

const pad = (n: number): string => String(n).padStart(2, '0');

function todayLocalDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function parseDateTime(value: string): {
  date: string;
  hour24: number;
  minute: number;
  hasTime: boolean;
} {
  if (!value || !value.includes('T')) {
    return { date: value || '', hour24: 9, minute: 0, hasTime: false };
  }
  const [datePart, timePart] = value.split('T');
  const [hStr, mStr] = (timePart || '').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const validHour = Number.isInteger(h) && h >= 0 && h <= 23;
  const validMin = Number.isInteger(m) && m >= 0 && m <= 59;
  return {
    date: datePart || '',
    hour24: validHour ? h : 9,
    minute: validMin ? m : 0,
    hasTime: validHour && validMin,
  };
}

function to12Hour(hour24: number): { hour12: number; meridiem: Meridiem } {
  const meridiem: Meridiem = hour24 >= 12 ? 'PM' : 'AM';
  const mod = hour24 % 12;
  return { hour12: mod === 0 ? 12 : mod, meridiem };
}

function to24Hour(hour12: number, meridiem: Meridiem): number {
  const normalized = hour12 % 12;
  return meridiem === 'PM' ? normalized + 12 : normalized;
}

function formatTimeDisplay(hour24: number, minute: number): string {
  const { hour12, meridiem } = to12Hour(hour24);
  return `${hour12}:${pad(minute)} ${meridiem}`;
}

function pointerDegrees(
  dial: HTMLDivElement,
  clientX: number,
  clientY: number,
): number {
  const rect = dial.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = clientX - cx;
  const dy = clientY - cy;
  const rad = Math.atan2(dx, -dy);
  const deg = (rad * 180) / Math.PI;
  return (deg + 360) % 360;
}

export default function DateTimeClockField({
  id,
  label,
  value,
  onChange,
  error,
  required,
  disabled = false,
}: DateTimeClockFieldProps) {
  const labelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<boolean>(false);

  const [open, setOpen] = useState<boolean>(false);
  const [mode, setMode] = useState<ClockMode>('hour');

  const parsed = parseDateTime(value);
  const { hour12, meridiem } = to12Hour(parsed.hour24);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  const commitDateAndTime = (nextDate: string, nextHour24: number, nextMinute: number): void => {
    const resolvedDate = nextDate || todayLocalDate();
    onChange(`${resolvedDate}T${pad(nextHour24)}:${pad(nextMinute)}`);
  };

  const handleDateChange = (nextDate: string): void => {
    if (!nextDate) {
      onChange('');
      return;
    }
    onChange(`${nextDate}T${pad(parsed.hour24)}:${pad(parsed.minute)}`);
  };

  const handleMeridiemChange = (nextMeridiem: Meridiem): void => {
    if (nextMeridiem === meridiem && parsed.hasTime) return;
    commitDateAndTime(parsed.date, to24Hour(hour12, nextMeridiem), parsed.minute);
  };

  const applyDialPointer = (clientX: number, clientY: number): void => {
    if (!dialRef.current) return;
    const deg = pointerDegrees(dialRef.current, clientX, clientY);
    if (mode === 'hour') {
      const snappedHour = Math.round(deg / 30) % 12 || 12;
      commitDateAndTime(parsed.date, to24Hour(snappedHour, meridiem), parsed.minute);
    } else {
      const snappedMinute = Math.round(deg / 6) % 60;
      commitDateAndTime(parsed.date, parsed.hour24, snappedMinute);
    }
  };

  const handleDialPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (disabled) return;
    e.preventDefault();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyDialPointer(e.clientX, e.clientY);
  };

  const handleDialPointerMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;
    applyDialPointer(e.clientX, e.clientY);
  };

  const handleDialPointerUp = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    applyDialPointer(e.clientX, e.clientY);
    if (mode === 'hour') {
      setMode('minute');
    }
  };

  const borderClass = error
    ? 'border-status-danger focus:border-status-danger focus:ring-status-danger/20'
    : 'border-border-subtle focus:border-brand focus:ring-brand/20';

  const activeAngleDeg = mode === 'hour' ? (hour12 % 12) * 30 : parsed.minute * 6;
  const activeRad = (activeAngleDeg * Math.PI) / 180;
  const tipX = DIAL_CENTER + LABEL_RADIUS * Math.sin(activeRad);
  const tipY = DIAL_CENTER - LABEL_RADIUS * Math.cos(activeRad);

  return (
    <div ref={containerRef} className="relative">
      <label
        id={labelId}
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-text-primary"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-status-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          id={id}
          name={id}
          type="date"
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          value={parsed.date}
          onChange={(e) => handleDateChange(e.target.value)}
          className={`min-h-[48px] w-full rounded-[var(--radius-control)] border bg-surface-card px-3.5 py-2.5 text-sm text-text-primary transition focus:outline-none focus:ring-2 disabled:bg-surface-elevated disabled:text-text-muted ${borderClass}`}
        />

        <button
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-labelledby={labelId}
          onClick={() => {
            setMode('hour');
            setOpen((prev) => !prev);
          }}
          className={`inline-flex min-h-[48px] min-w-[126px] cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-control)] border bg-surface-card px-3 py-2.5 text-sm font-medium tabular-nums transition hover:bg-surface-base focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-elevated disabled:text-text-muted ${
            error
              ? 'border-status-danger text-text-primary focus:ring-status-danger/20'
              : open
                ? 'border-brand text-brand-ink ring-2 ring-brand/20'
                : 'border-border-subtle text-text-primary focus:border-brand focus:ring-brand/20'
          }`}
        >
          <span className={parsed.hasTime ? 'text-text-primary' : 'text-text-muted'}>
            {parsed.hasTime ? formatTimeDisplay(parsed.hour24, parsed.minute) : 'Pick time'}
          </span>
          <Clock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label={`Choose time for ${label}`}
          className="absolute right-0 z-40 mt-2 w-[280px] rounded-[var(--radius-card)] border border-border-subtle bg-surface-card p-4 shadow-xl"
        >
          {/* Digital readout + AM/PM toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 text-2xl font-bold tabular-nums">
              <button
                type="button"
                onClick={() => setMode('hour')}
                aria-label="Select hour"
                className={`cursor-pointer rounded-[var(--radius-control)] px-2 py-1 transition ${
                  mode === 'hour'
                    ? 'bg-brand-soft text-brand-ink'
                    : 'text-text-primary hover:bg-surface-elevated'
                }`}
              >
                {pad(hour12)}
              </button>
              <span className="text-text-muted" aria-hidden="true">
                :
              </span>
              <button
                type="button"
                onClick={() => setMode('minute')}
                aria-label="Select minute"
                className={`cursor-pointer rounded-[var(--radius-control)] px-2 py-1 transition ${
                  mode === 'minute'
                    ? 'bg-brand-soft text-brand-ink'
                    : 'text-text-primary hover:bg-surface-elevated'
                }`}
              >
                {pad(parsed.minute)}
              </button>
            </div>

            <div
              role="group"
              aria-label="AM or PM"
              className="inline-flex rounded-[var(--radius-control)] border border-border-subtle bg-surface-base p-0.5"
            >
              {(['AM', 'PM'] as const).map((period) => {
                const active = meridiem === period;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => handleMeridiemChange(period)}
                    className={`cursor-pointer rounded-[calc(var(--radius-control)-4px)] px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? 'bg-brand text-white'
                        : 'text-text-muted hover:text-text-primary'
                    }`}
                  >
                    {period}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-1 text-xs text-text-muted">
            {mode === 'hour' ? 'Click or drag to choose hour' : 'Click or drag to choose minute'}
          </p>

          {/* 12-hour analog clock face */}
          <div className="mt-3 flex justify-center">
            <div
              ref={dialRef}
              onPointerDown={handleDialPointerDown}
              onPointerMove={handleDialPointerMove}
              onPointerUp={handleDialPointerUp}
              style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
              className="relative touch-none select-none rounded-full border border-border-subtle bg-surface-base"
            >
              <svg
                width={DIAL_SIZE}
                height={DIAL_SIZE}
                viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
              >
                <line
                  x1={DIAL_CENTER}
                  y1={DIAL_CENTER}
                  x2={tipX}
                  y2={tipY}
                  stroke="var(--color-brand)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r="4" fill="var(--color-brand)" />
                <circle cx={tipX} cy={tipY} r="17" fill="var(--color-brand)" />
              </svg>

              {(mode === 'hour' ? HOURS_12 : MINUTES_MARKERS).map((num, idx) => {
                const deg = idx * 30;
                const rad = (deg * Math.PI) / 180;
                const x = DIAL_CENTER + LABEL_RADIUS * Math.sin(rad);
                const y = DIAL_CENTER - LABEL_RADIUS * Math.cos(rad);
                const selected = mode === 'hour' ? num === hour12 : num === parsed.minute;
                return (
                  <span
                    key={num}
                    style={{ left: x, top: y }}
                    className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xs font-semibold tabular-nums ${
                      selected ? 'text-white' : 'text-text-primary'
                    }`}
                  >
                    {mode === 'hour' ? num : pad(num)}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Quick presets */}
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border-muted pt-3">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => commitDateAndTime(parsed.date, preset.hour24, preset.minute)}
                className="cursor-pointer rounded-[var(--radius-control)] border border-border-subtle bg-surface-base px-2 py-1 text-[11px] font-medium text-text-secondary transition hover:border-brand hover:text-brand-ink"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-[var(--radius-control)] bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {error && <p className="mt-1.5 text-xs font-medium text-status-danger-ink">{error}</p>}
    </div>
  );
}
