import { useEffect, useState } from "react";
import { DollarSign } from "lucide-react";
import api from "../../api/api";
import { useAuth } from "../../context/AuthContext";
import { DateRangeSelector } from "../../components/DateRangeSelector";
import { Pagination } from "../../components/Pagination";
import { ExportButtons } from "../../components/ExportButtons";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { PageHeader } from "../../components/ui/PageHeader";
import { SkeletonTableRows } from "../../components/ui/Skeleton";
import { extractErrorMessage } from "../../utils/apiError";
import { presetToRange, type DateRangePreset, type DateRangeValue } from "../../utils/dateRanges";
import { formatCurrency, formatNumber } from "../../utils/format";
import { REGIONS, type RevenueReportRow, type UserSummary, type PaginatedResponse } from "../../types";

export function RevenueReport() {
  const { user } = useAuth();
  const canFilterByRep = user?.role === "admin" || user?.role === "sales_manager";

  const [preset, setPreset] = useState<DateRangePreset>("thisQuarter");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisQuarter"));
  const [region, setRegion] = useState("");
  const [userId, setUserId] = useState("");
  const [reps, setReps] = useState<UserSummary[]>([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedResponse<RevenueReportRow> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (canFilterByRep) {
      api
        .get<{ items: UserSummary[] }>("/users")
        .then((res) => setReps(res.data.items))
        .catch((err) => setError(extractErrorMessage(err, "Failed to load sales reps")));
    }
  }, [canFilterByRep]);

  const params = { from: range.from, to: range.to, region: region || undefined, userId: userId || undefined };

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    api
      .get<PaginatedResponse<RevenueReportRow>>("/reports/revenue", { params: { ...params, page, limit: 15 } })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, "Failed to load revenue report"));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to, region, userId, page]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
    setPage(1);
  }

  return (
    <div>
      <PageHeader title="Revenue Report" actions={<ExportButtons path="/reports/revenue" params={params} filenameBase="revenue-report" />} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />
          <select
            value={region}
            onChange={(e) => {
              setPage(1);
              setRegion(e.target.value);
            }}
            aria-label="Filter by region"
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
          >
            <option value="">All regions</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {canFilterByRep && (
            <select
              value={userId}
              onChange={(e) => {
                setPage(1);
                setUserId(e.target.value);
              }}
              aria-label="Filter by sales rep"
              className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
            >
              <option value="">All reps</option>
              {reps.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </Card>

      <ErrorBanner message={error} className="mb-4" />

      {(data || isLoading) && (
        <Card>
          {data && data.items.length === 0 && !isLoading ? (
            <EmptyState icon={<DollarSign className="size-6" />} title="No revenue in this range" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Date</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Revenue</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Profit</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && !data ? (
                    <SkeletonTableRows rows={8} cols={4} />
                  ) : (
                    data?.items.map((row, i) => (
                      <tr key={i} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                        <td className="py-2.5 text-ink">{row.date}</td>
                        <td className="py-2.5 font-medium text-ink">{formatCurrency(row.revenue)}</td>
                        <td className="py-2.5 text-ink-muted">{formatCurrency(row.profit)}</td>
                        <td className="py-2.5 text-ink-muted">{formatNumber(row.orderCount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
          {data && data.items.length > 0 && (
            <div className="mt-3">
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
