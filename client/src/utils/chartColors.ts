// Fixed series order used across every multi-series chart in the app.
export const CHART_COLORS = ["#059669", "#0d9488", "#3b82f6", "#f59e0b"];

export const CHART_PRIMARY = CHART_COLORS[0];
export const CHART_SECONDARY = CHART_COLORS[1];
export const CHART_ACCENT = CHART_COLORS[2];
export const CHART_MUTED = CHART_COLORS[3];

// Theme-aware tokens for axes/grid/tooltip — resolve against the app's CSS variables so
// charts stay legible in both light and dark mode without hardcoding a color per theme.
export const CHART_TICK_COLOR = "rgb(var(--color-ink-muted))";
export const CHART_GRID_COLOR = "rgb(var(--color-border))";
export const CHART_TOOLTIP_STYLE = {
  backgroundColor: "rgb(var(--color-surface))",
  border: "1px solid rgb(var(--color-border))",
  borderRadius: "0.75rem",
  fontSize: 12,
};
export const CHART_TOOLTIP_LABEL_STYLE = { color: "rgb(var(--color-ink))", fontWeight: 600 };
export const CHART_TOOLTIP_ITEM_STYLE = { color: "rgb(var(--color-ink-muted))" };
export const CHART_LEGEND_STYLE = { color: "rgb(var(--color-ink-muted))", fontSize: 12 };
