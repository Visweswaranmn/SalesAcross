import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  CHART_PRIMARY,
  CHART_TICK_COLOR,
  CHART_GRID_COLOR,
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
} from "../../utils/chartColors";
import type { DailySalesPoint } from "../../types";

export function DailySalesChart({ data }: { data: DailySalesPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
        <XAxis dataKey="date" tick={{ fill: CHART_TICK_COLOR, fontSize: 10 }} tickFormatter={(d: string) => d.slice(5)} />
        <YAxis tick={{ fill: CHART_TICK_COLOR, fontSize: 12 }} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
        <Line type="monotone" dataKey="revenue" stroke={CHART_PRIMARY} name="Revenue" dot={false} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}
