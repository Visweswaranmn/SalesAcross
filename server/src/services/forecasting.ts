// Basic, isolated forecasting utilities using plain statistics (no ML dependency),
// as scoped: ordinary least-squares linear regression over an equally-spaced series.

export interface RegressionResult {
  slope: number;
  intercept: number;
}

export function linearRegression(values: number[]): RegressionResult {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0 };
  if (n === 1) return { slope: 0, intercept: values[0] };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let x = 0; x < n; x++) {
    const y = values[x];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }

  const denominator = n * sumXX - sumX * sumX;
  const slope = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// Predicts the value `stepsAhead` positions past the end of `values` (1 = the next point).
// Clamped to zero since revenue/sales figures cannot be negative.
export function predictNext(values: number[], stepsAhead = 1): number {
  if (values.length === 0) return 0;
  const { slope, intercept } = linearRegression(values);
  const nextX = values.length - 1 + stepsAhead;
  return round2(Math.max(0, slope * nextX + intercept));
}

// Projects `stepsAhead` future values in sequence, for charting a forecast segment.
export function projectSeries(values: number[], stepsAhead: number): number[] {
  if (values.length === 0 || stepsAhead <= 0) return [];
  const { slope, intercept } = linearRegression(values);
  return Array.from({ length: stepsAhead }, (_, i) => {
    const x = values.length + i;
    return round2(Math.max(0, slope * x + intercept));
  });
}

export interface SeasonalMonthIndex {
  monthNumber: number; // 1-12
  average: number;
  indexVsOverall: number | null; // 1.0 = average, >1 over-indexes, <1 under-indexes
  yearsOfData: number;
}

// Groups historical monthly totals by calendar month (across all available years) to
// reveal which months typically over/under-perform relative to the overall average.
export function seasonalIndex(monthlyTotals: { monthNumber: number; total: number }[]): SeasonalMonthIndex[] {
  const byMonth = new Map<number, number[]>();
  for (let m = 1; m <= 12; m++) byMonth.set(m, []);
  for (const { monthNumber, total } of monthlyTotals) {
    byMonth.get(monthNumber)?.push(total);
  }

  const overallValues = monthlyTotals.map((m) => m.total);
  const overallAverage = overallValues.length > 0 ? overallValues.reduce((a, b) => a + b, 0) / overallValues.length : 0;

  return Array.from(byMonth.entries()).map(([monthNumber, totals]) => {
    const average = totals.length > 0 ? totals.reduce((a, b) => a + b, 0) / totals.length : 0;
    return {
      monthNumber,
      average: round2(average),
      indexVsOverall: totals.length > 0 && overallAverage > 0 ? round2(average / overallAverage) : null,
      yearsOfData: totals.length,
    };
  });
}
