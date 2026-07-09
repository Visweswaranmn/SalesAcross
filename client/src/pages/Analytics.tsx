import { useEffect, useState } from "react";
import api from "../api/api";
import { ChartCard } from "../components/ChartCard";
import { DateRangeSelector } from "../components/DateRangeSelector";
import { MonthlySalesChart } from "../components/charts/MonthlySalesChart";
import { DailySalesChart } from "../components/charts/DailySalesChart";
import { SalesByCategoryChart } from "../components/charts/SalesByCategoryChart";
import { SalesByRegionChart } from "../components/charts/SalesByRegionChart";
import { RevenueTrendChart } from "../components/charts/RevenueTrendChart";
import { ProfitTrendChart } from "../components/charts/ProfitTrendChart";
import { TopCustomersChart } from "../components/charts/TopCustomersChart";
import { TopProductsChart } from "../components/charts/TopProductsChart";
import { presetToRange, type DateRangePreset, type DateRangeValue } from "../utils/dateRanges";
import type {
  MonthlySalesPoint,
  DailySalesPoint,
  CategorySales,
  RegionSales,
  RevenueTrendPoint,
  ProfitTrendPoint,
  TopCustomer,
  ProductPerformance,
  PaginatedResponse,
} from "../types";

export function Analytics() {
  const [preset, setPreset] = useState<DateRangePreset>("thisQuarter");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisQuarter"));

  const [monthlySales, setMonthlySales] = useState<MonthlySalesPoint[] | null>(null);
  const [dailySales, setDailySales] = useState<DailySalesPoint[] | null>(null);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[] | null>(null);

  const [category, setCategory] = useState<CategorySales[] | null>(null);
  const [region, setRegion] = useState<RegionSales[] | null>(null);
  const [revenueTrend, setRevenueTrend] = useState<RevenueTrendPoint[] | null>(null);
  const [profitTrend, setProfitTrend] = useState<ProfitTrendPoint[] | null>(null);
  const [topProducts, setTopProducts] = useState<ProductPerformance[] | null>(null);

  useEffect(() => {
    api.get<{ data: MonthlySalesPoint[] }>("/analytics", { params: { metric: "monthlySales" } }).then((res) => setMonthlySales(res.data.data));
    api.get<{ data: DailySalesPoint[] }>("/analytics", { params: { metric: "dailySales" } }).then((res) => setDailySales(res.data.data));
    api.get<{ data: TopCustomer[] }>("/analytics", { params: { metric: "topCustomers" } }).then((res) => setTopCustomers(res.data.data));
  }, []);

  useEffect(() => {
    setCategory(null);
    setRegion(null);
    setRevenueTrend(null);
    setProfitTrend(null);
    setTopProducts(null);

    const params = { from: range.from, to: range.to };
    api.get<{ data: CategorySales[] }>("/analytics", { params: { metric: "category", ...params } }).then((res) => setCategory(res.data.data));
    api.get<{ data: RegionSales[] }>("/analytics", { params: { metric: "region", ...params } }).then((res) => setRegion(res.data.data));
    api
      .get<{ data: RevenueTrendPoint[] }>("/analytics", { params: { metric: "revenueTrend", ...params } })
      .then((res) => setRevenueTrend(res.data.data));
    api
      .get<{ data: ProfitTrendPoint[] }>("/analytics", { params: { metric: "profitTrend", ...params } })
      .then((res) => setProfitTrend(res.data.data));
    api
      .get<PaginatedResponse<ProductPerformance>>("/products/performance", {
        params: { ...params, sortBy: "revenue", order: "desc", limit: 10 },
      })
      .then((res) => setTopProducts(res.data.items));
  }, [range.from, range.to]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Analytics</h2>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Monthly Sales (last 12 months)" isLoading={!monthlySales} isEmpty={!!monthlySales && monthlySales.every((d) => d.revenue === 0)}>
          {monthlySales && <MonthlySalesChart data={monthlySales} />}
        </ChartCard>

        <ChartCard title="Daily Sales (last 30 days)" isLoading={!dailySales} isEmpty={!!dailySales && dailySales.every((d) => d.revenue === 0)}>
          {dailySales && <DailySalesChart data={dailySales} />}
        </ChartCard>

        <ChartCard title="Top Customers (all-time lifetime value)" isLoading={!topCustomers} isEmpty={!!topCustomers && topCustomers.length === 0}>
          {topCustomers && <TopCustomersChart data={topCustomers} />}
        </ChartCard>
      </div>

      <div className="my-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-soft">
        <p className="text-sm font-medium text-ink-muted">Charts below respect this date range:</p>
        <DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Sales by Category" isLoading={!category} isEmpty={!!category && category.length === 0}>
          {category && <SalesByCategoryChart data={category} />}
        </ChartCard>

        <ChartCard title="Sales by Region" isLoading={!region} isEmpty={!!region && region.every((r) => r.revenue === 0)}>
          {region && <SalesByRegionChart data={region} />}
        </ChartCard>

        <ChartCard title="Revenue Trend" isLoading={!revenueTrend} isEmpty={!!revenueTrend && revenueTrend.every((d) => d.revenue === 0)}>
          {revenueTrend && <RevenueTrendChart data={revenueTrend} />}
        </ChartCard>

        <ChartCard title="Profit Trend" isLoading={!profitTrend} isEmpty={!!profitTrend && profitTrend.every((d) => d.profit === 0)}>
          {profitTrend && <ProfitTrendChart data={profitTrend} />}
        </ChartCard>

        <ChartCard title="Top Products (by revenue)" isLoading={!topProducts} isEmpty={!!topProducts && topProducts.length === 0}>
          {topProducts && <TopProductsChart data={topProducts} />}
        </ChartCard>
      </div>
    </div>
  );
}
