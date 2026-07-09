import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_PRIMARY, CHART_SECONDARY } from "../../utils/chartColors";
import type { RevenueTrendPoint } from "../../types";

interface MergedPoint {
  date: string;
  revenue: number | null;
  forecast: number | null;
}

interface RevenueTrendForecastChartProps {
  historical: RevenueTrendPoint[];
  projected: { date: string; revenue: number }[];
}

export function RevenueTrendForecastChart({ historical, projected }: RevenueTrendForecastChartProps) {
  const merged: MergedPoint[] = historical.map((d, i) => ({
    date: d.date,
    revenue: d.revenue,
    // Connect the dashed forecast line to the solid line's last real point.
    forecast: i === historical.length - 1 ? d.revenue : null,
  }));
  for (const p of projected) {
    merged.push({ date: p.date, revenue: null, forecast: p.revenue });
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={merged}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" tick={{ fill: "#000000", fontSize: 10 }} tickFormatter={(d: string) => d.slice(5)} />
        <YAxis tick={{ fill: "#000000", fontSize: 12 }} />
        <Tooltip labelStyle={{ color: "#000000" }} itemStyle={{ color: "#000000" }} />
        <Legend wrapperStyle={{ color: "#000000", fontSize: 12 }} />
        <Line type="monotone" dataKey="revenue" stroke={CHART_PRIMARY} name="Revenue" dot={false} strokeWidth={2} connectNulls={false} />
        <Line
          type="monotone"
          dataKey="forecast"
          stroke={CHART_SECONDARY}
          name="Forecast (estimate)"
          dot={false}
          strokeWidth={2}
          strokeDasharray="6 6"
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
