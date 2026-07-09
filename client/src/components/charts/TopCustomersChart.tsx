import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  CHART_SECONDARY,
  CHART_TICK_COLOR,
  CHART_GRID_COLOR,
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
} from "../../utils/chartColors";
import type { TopCustomer } from "../../types";

export function TopCustomersChart({ data }: { data: TopCustomer[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} layout="vertical" margin={{ left: 40 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
        <XAxis type="number" tick={{ fill: CHART_TICK_COLOR, fontSize: 12 }} />
        <YAxis type="category" dataKey="name" tick={{ fill: CHART_TICK_COLOR, fontSize: 11 }} width={120} />
        <Tooltip contentStyle={CHART_TOOLTIP_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
        <Bar dataKey="lifetimeValue" fill={CHART_SECONDARY} name="Lifetime Value" radius={[0, 6, 6, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
