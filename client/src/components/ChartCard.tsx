import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "./ui/Skeleton";
import { EmptyState } from "./ui/EmptyState";

interface ChartCardProps {
  title: string;
  isLoading: boolean;
  isEmpty: boolean;
  children: ReactNode;
}

export function ChartCard({ title, isLoading, isEmpty, children }: ChartCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-card border border-border bg-surface p-5 shadow-card"
    >
      <h3 className="mb-4 text-sm font-semibold text-ink">{title}</h3>
      {isLoading ? (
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
