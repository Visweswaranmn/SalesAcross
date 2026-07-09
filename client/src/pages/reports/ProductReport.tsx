import { useEffect, useState } from "react";
import { Package } from "lucide-react";
import api from "../../api/api";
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
import type { ProductPerformance, PaginatedResponse, Category, Brand } from "../../types";

export function ProductReport() {
  const [preset, setPreset] = useState<DateRangePreset>("thisQuarter");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisQuarter"));
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaginatedResponse<ProductPerformance> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ items: Category[] }>("/categories")
      .then((res) => setCategories(res.data.items))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load categories")));
    api
      .get<{ items: Brand[] }>("/brands")
      .then((res) => setBrands(res.data.items))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load brands")));
  }, []);

  const params = {
    from: range.from,
    to: range.to,
    categoryId: categoryId || undefined,
    brandId: brandId || undefined,
  };

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    api
      .get<PaginatedResponse<ProductPerformance>>("/reports/products", { params: { ...params, page, limit: 15 } })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, "Failed to load product report"));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to, categoryId, brandId, page]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
    setPage(1);
  }

  return (
    <div>
      <PageHeader title="Product Report" actions={<ExportButtons path="/reports/products" params={params} filenameBase="product-report" />} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />
          <select
            value={categoryId}
            onChange={(e) => {
              setPage(1);
              setCategoryId(e.target.value);
            }}
            aria-label="Filter by category"
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={brandId}
            onChange={(e) => {
              setPage(1);
              setBrandId(e.target.value);
            }}
            aria-label="Filter by brand"
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
          >
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <ErrorBanner message={error} className="mb-4" />

      {(data || isLoading) && (
        <Card>
          {data && data.items.length === 0 && !isLoading ? (
            <EmptyState icon={<Package className="size-6" />} title="No delivered orders match this filter" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Product</th>
                    <th className="py-2.5 font-semibold text-ink-muted">SKU</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Revenue</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Units Sold</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Profit</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && !data ? (
                    <SkeletonTableRows rows={8} cols={6} />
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
