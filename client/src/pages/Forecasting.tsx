import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import api from "../api/api";
import { ChartCard } from "../components/ChartCard";
import { DateRangeSelector } from "../components/DateRangeSelector";
import { RevenueTrendForecastChart } from "../components/charts/RevenueTrendForecastChart";
import { SeasonalPerformanceChart } from "../components/charts/SeasonalPerformanceChart";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { presetToRange, type DateRangePreset, type DateRangeValue } from "../utils/dateRanges";
import { formatCurrency } from "../utils/format";
import type { NextMonthForecast, RevenueTrendForecast, SeasonalPerformance } from "../types";

function EstimateBadge() {
  return (
    <Badge tone="info" icon={<Sparkles className="size-3" />}>
      Estimate
    </Badge>
  );
}

export function Forecasting() {
  const [preset, setPreset] = useState<DateRangePreset>("thisQuarter");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisQuarter"));

  const [nextMonth, setNextMonth] = useState<NextMonthForecast | null>(null);
  const [revenueTrend, setRevenueTrend] = useState<RevenueTrendForecast | null>(null);
  const [seasonal, setSeasonal] = useState<SeasonalPerformance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<NextMonthForecast>("/forecasting", { params: { metric: "nextMonthSales" } }).then((res) => setNextMonth(res.data));
    api.get<SeasonalPerformance>("/forecasting", { params: { metric: "seasonal" } }).then((res) => setSeasonal(res.data));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    api
      .get<RevenueTrendForecast>("/forecasting", {
        params: { metric: "revenueTrendForecast", from: range.from, to: range.to, daysAhead: 7 },
      })
      .then((res) => {
        if (!cancelled) setRevenueTrend(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load revenue trend forecast");
      });
    return () => {
      cancelled = true;
    };
  }, [range.from, range.to]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
  }

  return (
    <div>
      <h2 className="mb-2 text-lg font-bold text-ink">Forecasting</h2>
      <p className="mb-5 text-xs text-ink-subtle">
        All figures below are statistical estimates (linear regression over historical data), not guarantees.
      </p>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-1 flex items-center gap-2">
            <p className="text-sm font-medium text-ink-muted">Next Month Sales</p>
            <EstimateBadge />
          </div>
          {nextMonth ? (
            <>
              <p className="text-2xl font-bold text-ink">{formatCurrency(nextMonth.forecast.revenue)}</p>
              <p className="mt-1 text-xs text-ink-subtle">
                Forecast for {nextMonth.forecast.month}, based on the trailing {nextMonth.historicalMonths.length} months (
                {nextMonth.historicalMonths[0]?.month} – {nextMonth.historicalMonths[nextMonth.historicalMonths.length - 1]?.month})
              </p>
            </>
          ) : (
            <p className="text-sm text-ink-muted">Loading...</p>
          )}
        </Card>

        <ChartCard
          title="Seasonal Performance (all-time, by calendar month)"
          isLoading={!seasonal}
          isEmpty={!!seasonal && seasonal.data.every((d) => d.yearsOfData === 0)}
        >
          {seasonal && (
            <>
              <SeasonalPerformanceChart data={seasonal.data} />
              <p className="mt-2 text-xs text-ink-subtle">
                Based on {seasonal.historicalMonthsUsed} historical months. Emerald bars over-index vs. the overall average; blue bars
                under-index.
              </p>
            </>
          )}
        </ChartCard>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-soft">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-ink-muted">Revenue Trend Forecast</p>
          <EstimateBadge />
        </div>
        <DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      <Card>
        {!revenueTrend ? (
          <p className="text-sm text-ink-muted">Loading...</p>
        ) : (
          <>
            <RevenueTrendForecastChart historical={revenueTrend.historical} projected={revenueTrend.projected} />
            <p className="mt-2 text-xs text-ink-subtle">
              Historical window: {new Date(revenueTrend.historicalWindow.from).toLocaleDateString()} –{" "}
              {new Date(revenueTrend.historicalWindow.to).toLocaleDateString()}. Dashed segment projects{" "}
              {revenueTrend.projected.length} days ahead.
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
