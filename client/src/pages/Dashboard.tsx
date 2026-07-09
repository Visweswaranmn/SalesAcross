import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DollarSign, PackageSearch, ShoppingBag, TrendingUp, Users } from "lucide-react";
import api from "../api/api";
import { DateRangeSelector } from "../components/DateRangeSelector";
import { KpiCard } from "../components/KpiCard";
import { EmptyState } from "../components/ui/EmptyState";
import { SkeletonCard, SkeletonTableRows } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { presetToRange, type DateRangePreset, type DateRangeValue } from "../utils/dateRanges";
import { formatCurrency, formatNumber } from "../utils/format";
import type { DashboardKpis } from "../types";

export function Dashboard() {
  const { user } = useAuth();
  const [preset, setPreset] = useState<DateRangePreset>("thisMonth");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisMonth"));
  const [kpis, setKpis] = useState<DashboardKpis | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    api
      .get<DashboardKpis>("/dashboard/kpis", { params: { from: range.from, to: range.to } })
      .then((res) => {
        if (!cancelled) setKpis(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load dashboard data");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range.from, range.to]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
  }

  const firstName = user?.name?.split(" ")[0];

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-6 overflow-hidden rounded-card bg-gradient-to-br from-primary-700 via-primary-600 to-secondary-600 p-6 text-white shadow-card"
      >
        <h1 className="text-xl font-bold">Welcome back{firstName ? `, ${firstName}` : ""} 👋</h1>
        <p className="mt-1 text-sm text-white/80">Here&apos;s how your business is performing.</p>
      </motion.div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Overview</h2>
        <DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />
      </div>

      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      {isLoading && !kpis && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {kpis && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Total Revenue"
              value={formatCurrency(kpis.totalRevenue)}
              trendPercent={kpis.salesGrowth}
              icon={<DollarSign className="size-[18px]" />}
            />
            <KpiCard label="Total Orders" value={formatNumber(kpis.totalOrders)} icon={<ShoppingBag className="size-[18px]" />} />
            <KpiCard label="Profit" value={formatCurrency(kpis.profit)} icon={<TrendingUp className="size-[18px]" />} />
            <KpiCard
              label="Total Customers"
              value={formatNumber(kpis.totalCustomers)}
              subValue={`+${formatNumber(kpis.newCustomers)} new`}
              icon={<Users className="size-[18px]" />}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <KpiCard label="Monthly Sales" value={formatCurrency(kpis.monthlySales)} subValue="Current calendar month" />
            </div>
          </div>

          <div className="mt-6 rounded-card border border-border bg-surface p-5 shadow-card">
            <h3 className="mb-3 text-base font-semibold text-ink">Top Products</h3>
            {kpis.topProducts.length === 0 ? (
              <EmptyState icon={<PackageSearch className="size-6" />} title="No delivered orders in this range yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-2.5 font-semibold text-ink-muted">Product</th>
                      <th className="py-2.5 font-semibold text-ink-muted">Units Sold</th>
                      <th className="py-2.5 font-semibold text-ink-muted">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <SkeletonTableRows rows={3} cols={3} />
                    ) : (
                      kpis.topProducts.map((p) => (
                        <tr key={p.productId} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                          <td className="py-2.5 font-medium text-ink">{p.name}</td>
                          <td className="py-2.5 text-ink-muted">{formatNumber(p.unitsSold)}</td>
                          <td className="py-2.5 text-ink-muted">{formatCurrency(p.revenue)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
