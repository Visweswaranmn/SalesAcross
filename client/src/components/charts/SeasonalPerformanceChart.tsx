import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_PRIMARY, CHART_ACCENT } from "../../utils/chartColors";
import type { SeasonalMonth } from "../../types";

export function SeasonalPerformanceChart({ data }: { data: SeasonalMonth[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="monthName" tick={{ fill: "#000000", fontSize: 10 }} tickFormatter={(m: string) => m.slice(0, 3)} />
        <YAxis tick={{ fill: "#000000", fontSize: 12 }} />
        <Tooltip labelStyle={{ color: "#000000" }} itemStyle={{ color: "#000000" }} />
        <ReferenceLine y={0} stroke="#000000" />
        <Bar dataKey="average" name="Average Revenue">
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.indexVsOverall !== null && entry.indexVsOverall >= 1 ? CHART_PRIMARY : CHART_ACCENT} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
