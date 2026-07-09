import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "./ui/Skeleton";
import { EmptyState } from "./ui/EmptyState";

interface ChartCardProps {
  title: string;
  isLoading: boolean;
  isEmpty: boolean;
  isError?: boolean;
  children: ReactNode;
}

export function ChartCard({ title, isLoading, isEmpty, isError = false, children }: ChartCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-card border border-border bg-surface p-5 shadow-card"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{title}</h3>
      {isError ? (
        <div className="flex h-40 flex-col items-center justify-center gap-1 text-center">
          <p className="text-sm font-medium text-danger-600 dark:text-danger-500">Couldn&apos;t load this chart</p>
          <p className="text-xs text-ink-subtle">Try refreshing the page</p>
        </div>
      ) : isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : isEmpty ? (
        <EmptyState icon={<BarChart3 className="size-6" />} title="No data for this range" />
      ) : (
        children
      )}
    </motion.div>
  );
}
