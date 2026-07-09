import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarProps {
  value: Date | null;
  onChange: (date: Date) => void;
  minDate?: Date;
  maxDate?: Date;
}

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function stripTime(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function Calendar({ value, onChange, minDate, maxDate }: CalendarProps) {
  const [viewDate, setViewDate] = useState<Date>(() => value ?? new Date());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const startWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));

  function isDisabled(d: Date): boolean {
    if (minDate && d < stripTime(minDate)) return true;
    if (maxDate && d > stripTime(maxDate)) return true;
    return false;
  }

  return (
    <div className="w-72 p-3">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-hover hover:text-ink"
          aria-label="Previous month"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-sm font-semibold text-ink">
          {viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
        </span>
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-hover hover:text-ink"
          aria-label="Next month"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7">
        {WEEKDAY_LABELS.map((d) => (
          <div key={d} className="py-1 text-center text-xs font-medium text-ink-subtle">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((d, i) => {
          if (d === null) return <div key={`empty-${i}`} />;
          const disabled = isDisabled(d);
          const selected = value && isSameDay(d, value);
          const isToday = isSameDay(d, today);
          return (
            <div key={d.toISOString()} className="flex justify-center">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(d)}
                className={`flex size-9 items-center justify-center rounded-lg text-sm transition-colors ${
                  selected
                    ? "bg-primary-600 font-semibold text-white"
                    : isToday
                      ? "font-semibold text-primary-600 dark:text-primary-400"
                      : "text-ink hover:bg-surface-hover"
                } ${disabled ? "cursor-not-allowed opacity-30 hover:bg-transparent" : ""}`}
              >
                {d.getDate()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
