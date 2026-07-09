import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  CHART_PRIMARY,
  CHART_TICK_COLOR,
  CHART_GRID_COLOR,
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
} from "../../utils/chartColors";
import type { MonthlySalesPoint } from "../../types";

export function MonthlySalesChart({ data }: { data: MonthlySalesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
        <XAxis dataKey="month" tick={{ fill: CHART_TICK_COLOR, fontSize: 12 }} />
        <YAxis tick={{ fill: CHART_TICK_COLOR, fontSize: 12 }} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
        <Bar dataKey="revenue" fill={CHART_PRIMARY} name="Revenue" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
