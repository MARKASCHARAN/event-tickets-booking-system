import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function parseYyyyMmDd(value?: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

function toYyyyMmDd(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export interface CalendarProps {
  value?: string;
  onChange: (nextValue: string) => void;
  className?: string;
}

export function Calendar({ value, onChange, className }: CalendarProps) {
  const selectedDate = useMemo(() => parseYyyyMmDd(value), [value]);
  const today = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState<number>(
    () => selectedDate?.getFullYear() ?? today.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState<number>(
    () => selectedDate?.getMonth() ?? today.getMonth()
  );

  useEffect(() => {
    if (selectedDate) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [selectedDate]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells: Array<number | null> = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div
      className={cn(
        'w-72 rounded-2xl border border-white/15 bg-zinc-950/95 p-4 text-foreground shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl',
        className
      )}
    >
      {/* Month / Year Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <span className="font-cabin text-sm font-semibold text-white">
          {MONTH_NAMES[viewMonth]}, {viewYear}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 transition hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 transition hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Columns */}
      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="mt-1 grid grid-cols-7 gap-1 text-center">
        {cells.map((dayNumber, idx) => {
          if (dayNumber === null) {
            return <div key={`empty-${idx}`} className="h-8" />;
          }

          const cellDate = new Date(viewYear, viewMonth, dayNumber);
          const cellIso = toYyyyMmDd(cellDate);
          const isSelected = Boolean(value && value === cellIso);
          const isToday = cellIso === toYyyyMmDd(today);

          return (
            <button
              key={cellIso}
              type="button"
              onClick={() => onChange(cellIso)}
              className={cn(
                'flex h-8 w-8 mx-auto items-center justify-center rounded-xl text-xs font-medium transition cursor-pointer',
                isSelected
                  ? 'bg-primary text-white font-semibold shadow-[0_0_16px_rgba(123,57,252,0.55)]'
                  : isToday
                    ? 'ring-1 ring-primary/70 bg-primary/10 text-purple-200 hover:bg-primary/25'
                    : 'text-zinc-200 hover:bg-white/10 hover:text-white'
              )}
            >
              {dayNumber}
            </button>
          );
        })}
      </div>

      {/* Footer Clear Action */}
      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
        <button
          type="button"
          onClick={() => {
            const nowStr = toYyyyMmDd(today);
            setViewYear(today.getFullYear());
            setViewMonth(today.getMonth());
            onChange(nowStr);
          }}
          className="text-xs font-medium text-purple-300 hover:text-white cursor-pointer"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => onChange('')}
          className="text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  className?: string;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Select date',
  className,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const parsed = parseYyyyMmDd(value);
  const formattedLabel = parsed
    ? parsed.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-left text-sm transition hover:border-white/25 focus:border-primary focus:outline-none cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <CalendarIcon className="h-4 w-4 shrink-0 text-primary" />
            <span className={formattedLabel ? 'text-white' : 'text-zinc-500'}>
              {formattedLabel || placeholder}
            </span>
          </span>
        </button>

        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            aria-label="Clear date"
            className="absolute right-2.5 rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 top-full z-40 mt-2">
          <Calendar
            value={value}
            onChange={(nextVal) => {
              onChange(nextVal);
              setIsOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

