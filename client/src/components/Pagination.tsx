import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Pagination as PaginationValue } from "../types";
import { Button } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";

interface PaginationProps {
  pagination: PaginationValue;
  onPageChange: (page: number) => void;
}

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "ellipsis")[] = [1];
  if (current > 3) pages.push("ellipsis");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);

  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function Pagination({ pagination, onPageChange }: PaginationProps) {
  const { page, totalPages, total } = pagination;
  const pages = getPageNumbers(page, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm text-ink-muted">
      <span>
        Page {page} of {totalPages} ({total} total)
      </span>
      <div className="flex items-center gap-1">
        <Tooltip content="Previous page">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            icon={<ChevronLeft className="size-3.5" />}
            aria-label="Previous page"
          />
        </Tooltip>

        {pages.map((p, i) =>
          p === "ellipsis" ? (
            <span key={`ellipsis-${i}`} className="px-1 text-ink-subtle">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                p === page ? "bg-primary-600 text-white shadow-soft" : "text-ink-muted hover:bg-surface-hover hover:text-ink"
              }`}
            >
              {p}
            </button>
          )
        )}

        <Tooltip content="Next page">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            icon={<ChevronRight className="size-3.5" />}
            aria-label="Next page"
          />
        </Tooltip>
      </div>
    </div>
  );
}
