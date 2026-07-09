import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus, Users } from "lucide-react";
import api from "../api/api";
import { Pagination } from "../components/Pagination";
import { SegmentBadge } from "../components/SegmentBadge";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { SkeletonTableRows } from "../components/ui/Skeleton";
import { buttonClasses } from "../components/ui/Button";
import { FilterBar } from "../components/ui/FilterBar";
import { SearchInput } from "../components/ui/SearchInput";
import { REGIONS, type Customer, type PaginatedResponse } from "../types";

export function Customers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState<string>("");
  const [data, setData] = useState<PaginatedResponse<Customer> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<Customer>>("/customers", {
        params: { page, limit: 10, search: search || undefined, region: region || undefined },
      })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load customers");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, region]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Customers</h2>
        <Link to="/customers/new" className={buttonClasses("primary", "md")}>
          <UserPlus className="size-4" /> Add Customer
        </Link>
      </div>

      <FilterBar
        hasActiveFilters={!!search || !!region}
        onClear={() => {
          setSearch("");
          setRegion("");
          setPage(1);
        }}
      >
        <SearchInput
          placeholder="Search by name or email..."
          value={search}
          onChange={(v) => {
            setPage(1);
            setSearch(v);
          }}
        />
        <select
          value={region}
          onChange={(e) => {
            setPage(1);
            setRegion(e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink"
        >
          <option value="">All regions</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </FilterBar>

      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      {(data || isLoading) && (
        <Card>
          {data && data.items.length === 0 && !isLoading ? (
            <EmptyState icon={<Users className="size-6" />} title="No customers found" description="Try a different search or add your first customer." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Name</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Email</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Region</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Segment</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && !data ? (
                    <SkeletonTableRows rows={6} cols={4} />
                  ) : (
                    data?.items.map((c) => (
                      <tr key={c._id} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                        <td className="py-2.5">
                          <Link to={`/customers/${c._id}`} className="font-medium text-ink hover:text-primary-600 dark:hover:text-primary-400">
                            {c.name}
                          </Link>
                        </td>
                        <td className="py-2.5 text-ink-muted">{c.email}</td>
                        <td className="py-2.5 text-ink-muted">{c.region}</td>
                        <td className="py-2.5">
                          <SegmentBadge segment={c.segment} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
          {data && data.items.length > 0 && (
            <div className="mt-3">
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
