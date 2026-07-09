import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle, ShoppingCart } from "lucide-react";
import api from "../api/api";
import { Pagination } from "../components/Pagination";
import { OrderStatusBadge } from "../components/OrderStatusBadge";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { SkeletonTableRows } from "../components/ui/Skeleton";
import { buttonClasses } from "../components/ui/Button";
import { FilterBar } from "../components/ui/FilterBar";
import { formatCurrency } from "../utils/format";
import { ORDER_STATUSES, type OrderView, type PaginatedResponse } from "../types";

export function Orders() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [data, setData] = useState<PaginatedResponse<OrderView> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    api
      .get<PaginatedResponse<OrderView>>("/orders", { params: { page, limit: 10, status: status || undefined } })
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load orders");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, status]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Orders</h2>
        <Link to="/orders/new" className={buttonClasses("primary", "md")}>
          <PlusCircle className="size-4" /> Create Order
        </Link>
      </div>

      <FilterBar
        hasActiveFilters={!!status}
        onClear={() => {
          setStatus("");
          setPage(1);
        }}
      >
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm capitalize text-ink"
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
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
            <EmptyState icon={<ShoppingCart className="size-6" />} title="No orders found" description="Try a different filter or create your first order." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Date</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Customer</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Rep</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Status</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading && !data ? (
                    <SkeletonTableRows rows={6} cols={5} />
                  ) : (
                    data?.items.map((o) => (
                      <tr key={o._id} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                        <td className="py-2.5">
                          <Link to={`/orders/${o._id}`} className="font-medium text-ink hover:text-primary-600 dark:hover:text-primary-400">
                            {new Date(o.orderDate).toLocaleDateString()}
                          </Link>
                        </td>
                        <td className="py-2.5 text-ink-muted">{typeof o.customerId === "object" ? o.customerId.name : ""}</td>
                        <td className="py-2.5 text-ink-muted">{typeof o.userId === "object" ? o.userId.name : ""}</td>
                        <td className="py-2.5">
                          <OrderStatusBadge status={o.status} />
                        </td>
                        <td className="py-2.5 font-medium text-ink">{formatCurrency(o.totalAmount)}</td>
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
