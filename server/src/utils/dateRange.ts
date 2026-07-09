export interface DateRange {
  from: Date;
  to: Date;
}

export function parseDateRange(fromRaw: unknown, toRaw: unknown): DateRange | null {
  if (typeof fromRaw !== "string" || typeof toRaw !== "string") return null;

  const from = new Date(fromRaw);
  const to = new Date(toRaw);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;
  if (from > to) return null;

  return { from, to };
}

export function previousPeriod({ from, to }: DateRange): DateRange {
  const lengthMs = to.getTime() - from.getTime();
  const prevTo = new Date(from.getTime() - 1);
  const prevFrom = new Date(prevTo.getTime() - lengthMs);
  return { from: prevFrom, to: prevTo };
}

export function currentCalendarMonthRange(now: Date = new Date()): DateRange {
  const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  return { from, to: now };
}
