import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Card } from "./Card";
import { Button } from "./Button";

interface FilterBarProps {
  children: ReactNode;
  hasActiveFilters?: boolean;
  onClear?: () => void;
}

export function FilterBar({ children, hasActiveFilters = false, onClear }: FilterBarProps) {
  return (
    <Card className="mb-4">
      <div className="flex flex-wrap items-center gap-3">
        {children}
        {hasActiveFilters && onClear && (
          <Button type="button" variant="ghost" size="sm" onClick={onClear} icon={<X className="size-3.5" />}>
            Clear filters
          </Button>
        )}
      </div>
    </Card>
  );
}
