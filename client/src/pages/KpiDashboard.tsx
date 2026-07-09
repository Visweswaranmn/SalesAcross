import { useEffect, useState, type FormEvent } from "react";
import { Percent, Repeat, Target, UserPlus, Wallet } from "lucide-react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { DateRangeSelector } from "../components/DateRangeSelector";
import { KpiCard } from "../components/KpiCard";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Input } from "../components/ui/Input";
import { DatePicker } from "../components/ui/DatePicker";
import { Select } from "../components/ui/Select";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { PageHeader } from "../components/ui/PageHeader";
import { SkeletonCard } from "../components/ui/Skeleton";
import { extractErrorMessage } from "../utils/apiError";
import { presetToRange, type DateRangePreset, type DateRangeValue } from "../utils/dateRanges";
import { formatCurrency, formatNumber } from "../utils/format";
import type { KpiDashboard as KpiDashboardData, UserSummary } from "../types";

function formatPercent(value: number | null): string {
  return value === null ? "N/A" : `${(value * 100).toFixed(1)}%`;
}

function AchievementBadge({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-ink-muted">N/A</span>;
  return <Badge tone={pct >= 100 ? "success" : "warning"}>{pct.toFixed(1)}%</Badge>;
}

export function KpiDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = user?.role === "admin" || user?.role === "sales_manager";

  const [preset, setPreset] = useState<DateRangePreset>("thisMonth");
  const [range, setRange] = useState<DateRangeValue>(() => presetToRange("thisMonth"));
  const [data, setData] = useState<KpiDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reps, setReps] = useState<UserSummary[]>([]);
  const [visitDate, setVisitDate] = useState("");
  const [visitCount, setVisitCount] = useState(0);
  const [targetUserId, setTargetUserId] = useState("");
  const [targetPeriod, setTargetPeriod] = useState("");
  const [targetAmount, setTargetAmount] = useState(0);

  function load() {
    setError(null);
    setIsLoading(true);
    api
      .get<KpiDashboardData>("/kpis", { params: { from: range.from, to: range.to } })
      .then((res) => setData(res.data))
      .catch((err) => setError(extractErrorMessage(err, "Failed to load KPI dashboard")))
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.from, range.to]);

  useEffect(() => {
    if (canManage) {
      api
        .get<{ items: UserSummary[] }>("/users")
        .then((res) => {
          const nonAdmin = res.data.items.filter((u) => u.role !== "admin");
          setReps(nonAdmin);
          if (nonAdmin.length > 0) setTargetUserId(nonAdmin[0]._id);
        })
        .catch((err) => setError(extractErrorMessage(err, "Failed to load sales reps")));
    }
  }, [canManage]);

  function handleRangeChange(nextPreset: DateRangePreset, nextRange: DateRangeValue) {
    setPreset(nextPreset);
    setRange(nextRange);
  }

  async function handleRecordVisits(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/site-visits", { date: visitDate, visits: visitCount });
      showToast("Site visits recorded");
      load();
    } catch {
      showToast("Failed to save site visits", "error");
    }
  }

  async function handleSetTarget(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post("/sales-targets", { userId: targetUserId, period: targetPeriod, targetAmount });
      showToast("Sales target saved");
      load();
    } catch {
      showToast("Failed to save sales target", "error");
    }
  }

  return (
    <div>
      <PageHeader title="KPI Dashboard" actions={<DateRangeSelector preset={preset} range={range} onChange={handleRangeChange} />} />

      <ErrorBanner message={error} className="mb-4" />

      {isLoading && !data && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {data && (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard label="Profit Margin" value={formatPercent(data.profitMargin)} icon={<Percent className="size-[18px]" />} />
            <KpiCard
              label="Conversion Rate"
              value={formatPercent(data.conversionRate)}
              subValue={`${formatNumber(data.visits)} visits`}
              icon={<Target className="size-[18px]" />}
            />
            <KpiCard label="Average Order Value" value={formatCurrency(data.averageOrderValue)} icon={<Wallet className="size-[18px]" />} />
            <KpiCard label="Customer Retention" value={formatPercent(data.customerRetention)} icon={<Repeat className="size-[18px]" />} />
            <KpiCard label="Customer Acquisition" value={formatNumber(data.customerAcquisition)} icon={<UserPlus className="size-[18px]" />} />
          </div>

          <Card className="mb-6">
            <h3 className="mb-3 text-base font-semibold text-ink">Sales Target Achievement</h3>
            {data.targetAchievement.perRep.length === 0 ? (
              <p className="text-sm text-ink-muted">No sales targets set for this period.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-2.5 font-semibold text-ink-muted">Rep</th>
                      <th className="py-2.5 font-semibold text-ink-muted">Target</th>
                      <th className="py-2.5 font-semibold text-ink-muted">Actual</th>
                      <th className="py-2.5 font-semibold text-ink-muted">Achievement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.targetAchievement.perRep.map((r) => (
                      <tr key={r.userId} className="border-b border-border transition-colors hover:bg-surface-hover">
                        <td className="py-2.5 font-medium text-ink">{r.name}</td>
                        <td className="py-2.5 text-ink-muted">{formatCurrency(r.target)}</td>
                        <td className="py-2.5 text-ink-muted">{formatCurrency(r.actual)}</td>
                        <td className="py-2.5">
                          <AchievementBadge pct={r.achievementPct} />
                        </td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <td className="py-2.5 text-ink">Team Total</td>
                      <td className="py-2.5 text-ink">{formatCurrency(data.targetAchievement.team.target)}</td>
                      <td className="py-2.5 text-ink">{formatCurrency(data.targetAchievement.team.actual)}</td>
                      <td className="py-2.5">
                        <AchievementBadge pct={data.targetAchievement.team.achievementPct} />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {canManage && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <h3 className="mb-1 text-base font-semibold text-ink">Record Site Visits</h3>
            <p className="mb-3 text-xs text-ink-subtle">Manual stub for conversion rate — no visit-tracking system exists yet.</p>
            <form onSubmit={handleRecordVisits}>
              <div className="flex flex-wrap items-end gap-2">
                <DatePicker label="Date" value={visitDate} onChange={setVisitDate} />
                <div className="w-28">
                  <Input
                    label="Visits"
                    type="number"
                    min={0}
                    required
                    value={visitCount}
                    onChange={(e) => setVisitCount(Number(e.target.value))}
                  />
                </div>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </Card>

          <Card>
            <h3 className="mb-3 text-base font-semibold text-ink">Set Sales Target</h3>
            <form onSubmit={handleSetTarget}>
              <div className="flex flex-wrap items-end gap-2">
                <div className="w-40">
                  <Select label="Rep" value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)}>
                    {reps.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-36">
                  <Input label="Period" type="month" required onChange={(e) => setTargetPeriod(e.target.value)} />
                </div>
                <div className="w-32">
                  <Input
                    label="Target amount"
                    type="number"
                    min={0}
                    required
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(Number(e.target.value))}
                  />
                </div>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
