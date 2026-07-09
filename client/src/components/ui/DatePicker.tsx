import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "./Calendar";

interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  maxDate?: string;
}

function parseDateInput(value: string): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DatePicker({ label, value, onChange, minDate, maxDate }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dateValue = parseDateInput(value);
  const displayValue = dateValue ? dateValue.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "Select date";

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className="flex items-center gap-2 whitespace-nowrap rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
      >
        <CalendarDays className="size-4 shrink-0 text-ink-subtle" />
        <span className="truncate">{displayValue}</span>
      </button>

      {isOpen && (
        <div className="absolute z-30 mt-2 animate-scale-in rounded-2xl border border-border bg-surface shadow-card-hover">
          <Calendar
            value={dateValue}
            onChange={(d) => {
              onChange(formatDateInput(d));
              setIsOpen(false);
            }}
            minDate={minDate ? (parseDateInput(minDate) ?? undefined) : undefined}
            maxDate={maxDate ? (parseDateInput(maxDate) ?? undefined) : undefined}
          />
        </div>
      )}
    </div>
  );
}
