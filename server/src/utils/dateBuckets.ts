function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// Generates every YYYY-MM-DD day key in [from, to] inclusive, so chart series stay
// continuous even on days with zero orders (aggregation only returns days with data).
export function generateDayKeys(from: Date, to: Date): string[] {
  const keys: string[] = [];
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()));
  while (cursor <= end) {
    keys.push(toDayKey(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}

export function generateMonthKeys(monthsBack: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

// Every "YYYY-MM" month key touched by [from, to], inclusive - used to match
// monthly SalesTarget records against an arbitrary (not necessarily month-aligned) range.
//
// "Calendar month" here means the client's local calendar month, but from/to arrive
// as absolute UTC instants. A client in a positive-offset timezone (e.g. IST, UTC+5:30)
// sends "start of July" as `2026-06-30T18:30:00.000Z`, whose UTC month is June - which
// would wrongly pull last month's target into this month's achievement. Nudging by 12h
// before reading the UTC month corrects any timezone offset within +/-12h (nearly all
// real-world zones) without affecting true UTC-aligned inputs (e.g. from tests/Postman).
const TIMEZONE_NUDGE_MS = 12 * 60 * 60 * 1000;

export function monthKeysInRange(from: Date, to: Date): string[] {
  const nudgedFrom = new Date(from.getTime() + TIMEZONE_NUDGE_MS);
  const nudgedTo = new Date(to.getTime() + TIMEZONE_NUDGE_MS);

  const keys: string[] = [];
  const cursor = new Date(Date.UTC(nudgedFrom.getUTCFullYear(), nudgedFrom.getUTCMonth(), 1));
  const end = new Date(Date.UTC(nudgedTo.getUTCFullYear(), nudgedTo.getUTCMonth(), 1));
  while (cursor <= end) {
    keys.push(`${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return keys;
}

export function trailingMovingAverage(values: number[], windowSize: number): number[] {
  return values.map((_, i) => {
    const start = Math.max(0, i - windowSize + 1);
    const window = values.slice(start, i + 1);
    return Math.round((window.reduce((sum, v) => sum + v, 0) / window.length) * 100) / 100;
  });
}
