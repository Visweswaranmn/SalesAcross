export type DateRangePreset = "thisMonth" | "lastMonth" | "thisQuarter" | "custom";

export interface DateRangeValue {
  from: string;
  to: string;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

// A date-only string like "2026-06-15" is parsed by `new Date(value)` as UTC midnight
// (per spec), but startOfDay() then reads it back via *local* getters — in any
// negative-UTC-offset timezone that silently rolls the date back by one day. Parsing
// the components directly and constructing a local Date avoids the UTC round-trip.
function parseDateOnlyLocal(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function presetToRange(preset: DateRangePreset, now: Date = new Date()): DateRangeValue {
  if (preset === "thisMonth") {
    return { from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(), to: now.toISOString() };
  }
  if (preset === "lastMonth") {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { from: from.toISOString(), to: to.toISOString() };
  }
  if (preset === "thisQuarter") {
    const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
    const from = new Date(now.getFullYear(), quarterStartMonth, 1);
    return { from: from.toISOString(), to: now.toISOString() };
  }
  // custom: default to this month until the user picks explicit dates
  return { from: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(), to: now.toISOString() };
}

export function toDateInputValue(iso: string): string {
  // Read local calendar components instead of slicing the UTC string directly — an
  // end-of-day boundary (23:59:59 local) can serialize into a different UTC calendar
  // day depending on the local timezone offset, which a naive slice would then
  // display incorrectly.
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromDateInputValue(value: string, endOfDay = false): string {
  const d = startOfDay(parseDateOnlyLocal(value));
  if (endOfDay) d.setHours(23, 59, 59, 999);
  return d.toISOString();
}
