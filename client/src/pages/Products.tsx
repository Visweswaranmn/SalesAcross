import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart2, PackagePlus, PackageSearch, Tags } from "lucide-react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import { Pagination } from "../components/Pagination";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { SkeletonTableRows } from "../components/ui/Skeleton";
import { buttonClasses } from "../components/ui/Button";
import { FilterBar } from "../components/ui/FilterBar";
import { SearchInput } from "../components/ui/SearchInput";
import { formatCurrency } from "../utils/format";
import type { Product, PaginatedResponse } from "../types";

export function Products() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "sales_manager";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<Product>>("/products", {
        params: { page, limit: 10, search: search || undefined, lowStock: lowStockOnly ? "true" : undefined },
      })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load products");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, search, lowStockOnly]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Products</h2>
        <div className="flex gap-2">
          <Link to="/products/performance" className={buttonClasses("outline", "md")}>
            <BarChart2 className="size-4" /> Performance
          </Link>
          {canManage && (
            <Link to="/products/catalog" className={buttonClasses("outline", "md")}>
              <Tags className="size-4" /> Categories & Brands
            </Link>
          )}
          {canManage && (
            <Link to="/products/new" className={buttonClasses("primary", "md")}>
              <PackagePlus className="size-4" /> Add Product
            </Link>
          )}
        </div>
      </div>

      <FilterBar
        hasActiveFilters={!!search || lowStockOnly}
        onClear={() => {
          setSearch("");
          setLowStockOnly(false);
          setPage(1);
        }}
      >
        <SearchInput
          placeholder="Search by name or SKU..."
          value={search}
          onChange={(v) => {
            setPage(1);
            setSearch(v);
          }}
        />
        <label className="flex items-center gap-2 text-sm font-medium text-ink-muted">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              setPage(1);
              setLowStockOnly(e.target.checked);
            }}
            className="size-4 rounded border-border text-primary-600 focus:ring-primary-500/30"
          />
          Low stock only
        </label>
      </FilterBar>

      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}

      {(data || isLoading) && (
        <Card>
          {data && data.items.length === 0 && !isLoading ? (
            <EmptyState icon={<PackageSearch className="size-6" />} title="No products found" description="Try a different search or add your first product." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Name</th>
                    <th className="py-2.5 font-semibold text-ink-muted">SKU</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Category</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Sell Price</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Stock</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && !data ? (
                    <SkeletonTableRows rows={6} cols={6} />
                  ) : (
                    data?.items.map((p) => (
                      <tr key={p._id} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                        <td className="py-2.5">
                          <Link to={`/products/${p._id}`} className="font-medium text-ink hover:text-primary-600 dark:hover:text-primary-400">
                            {p.name}
                          </Link>
                        </td>
                        <td className="py-2.5 text-ink-muted">{p.sku}</td>
                        <td className="py-2.5 text-ink-muted">{p.categoryId?.name}</td>
                        <td className="py-2.5 text-ink-muted">{formatCurrency(p.sellPrice)}</td>
                        <td className="py-2.5 text-ink-muted">{p.stockQuantity}</td>
                        <td className="py-2.5">
                          {p.isLowStock ? <Badge tone="warning">Reorder</Badge> : <Badge tone="success">In stock</Badge>}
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
