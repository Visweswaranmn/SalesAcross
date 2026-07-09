import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, BarChart2 } from "lucide-react";
import api from "../api/api";
import { DateRangeSelector } from "../components/DateRangeSelector";
import { Pagination } from "../components/Pagination";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { SkeletonTableRows } from "../components/ui/Skeleton";
import { presetToRange, type DateRangePreset, type DateRangeValue } from "../utils/dateRanges";
import { formatCurrency, formatNumber } from "../utils/format";
import type { PaginatedResponse, ProductPerformance as ProductPerformanceRow } from "../types";

type SortField = "revenue" | "unitsSold" | "profit" | "profitMargin";

const COLUMNS: { field: SortField; label: string }[] = [
  { field: "revenue", label: "Revenue" },
  { field: "unitsSold", label: "Units Sold" },
  { field: "profit", label: "Profit" },
  { field: "profitMargin", label: "Profit Margin" },
];

export function ProductPerformance() {
  const [preset, setPreset] = useState<DateRangePreset>("thisQuarter");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisQuarter"));
  const [sortBy, setSortBy] = useState<SortField>("revenue");
  const [order, setOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedResponse<ProductPerformanceRow> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<ProductPerformanceRow>>("/products/performance", {
        params: { from: range.from, to: range.to, sortBy, order, page, limit: 10 },
      })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load product performance");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range.from, range.to, sortBy, order, page]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
    setPage(1);
  }

  function handleSort(field: SortField) {
    if (field === sortBy) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setOrder("desc");
    }
    setPage(1);
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Product Performance</h2>
        <DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      {(data || isLoading) && (
        <Card>
          {data && data.items.length === 0 && !isLoading ? (
            <EmptyState icon={<BarChart2 className="size-6" />} title="No delivered orders in this range yet" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Product</th>
                    <th className="py-2.5 font-semibold text-ink-muted">SKU</th>
                    {COLUMNS.map((col) => (
                      <th key={col.field} className="py-2.5 font-semibold text-ink-muted">
                        <button
                          type="button"
                          onClick={() => handleSort(col.field)}
                          className="inline-flex items-center gap-1 hover:text-ink"
                        >
                          {col.label}
                          {sortBy === col.field && (order === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading && !data ? (
                    <SkeletonTableRows rows={6} cols={6} />
                  ) : (
                    data?.items.map((row) => (
                      <tr key={row.productId} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                        <td className="py-2.5 font-medium text-ink">{row.name}</td>
                        <td className="py-2.5 text-ink-muted">{row.sku}</td>
                        <td className="py-2.5 text-ink-muted">{formatCurrency(row.revenue)}</td>
                        <td className="py-2.5 text-ink-muted">{formatNumber(row.unitsSold)}</td>
                        <td className="py-2.5 text-ink-muted">{formatCurrency(row.profit)}</td>
                        <td className="py-2.5 text-ink-muted">{(row.profitMargin * 100).toFixed(1)}%</td>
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
