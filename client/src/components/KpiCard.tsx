import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  subValue?: string;
  trendPercent?: number | null;
  icon?: ReactNode;
}

export function KpiCard({ label, value, subValue, trendPercent, icon }: KpiCardProps) {
  const hasTrend = typeof trendPercent === "number";
  const isUp = hasTrend && trendPercent >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.25 }}
      className="rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-ink-muted">{label}</p>
        {icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-ink">{value}</p>
      <div className="mt-2 flex items-center gap-2">
        {hasTrend && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-semibold ${
              isUp
                ? "bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-500"
                : "bg-danger-50 text-danger-700 dark:bg-danger-500/10 dark:text-danger-500"
            }`}
          >
            {isUp ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(trendPercent).toFixed(1)}%
          </span>
        )}
        {subValue && <span className="text-xs font-medium text-ink-subtle">{subValue}</span>}
      </div>
    </motion.div>
  );
}
