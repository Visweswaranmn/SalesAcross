import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Pencil, RotateCcw, User, Wallet } from "lucide-react";
import api from "../api/api";
import { formatCurrency } from "../utils/format";
import { nextValidStatuses } from "../utils/orderStatusTransitions";
import { OrderStatusBadge } from "../components/OrderStatusBadge";
import { Card } from "../components/ui/Card";
import { Button, buttonClasses } from "../components/ui/Button";
import type { OrderView, OrderStatus } from "../types";

function refLabel(ref: unknown, field: string): string {
  if (ref && typeof ref === "object" && field in ref) {
    // @ts-expect-error - narrow populated ref shape at runtime
    return ref[field];
  }
  return "";
}

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [productNames, setProductNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [returnFormFor, setReturnFormFor] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");

  function load() {
    api
      .get<{ order: OrderView }>(`/orders/${id}`)
      .then((res) => {
        setOrder(res.data.order);
        const names: Record<string, string> = {};
        for (const item of res.data.order.items) {
          if (typeof item.productId === "object") names[item.productId._id] = item.productId.name;
        }
        setProductNames(names);
      })
      .catch(() => setError("Failed to load order"));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleStatusChange(status: OrderStatus) {
    setActionError(null);
    try {
      await api.patch(`/orders/${id}/status`, { status });
      load();
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Failed to update status")
          : "Failed to update status";
      setActionError(message);
    }
  }

  async function handleRequestReturn(productId: string) {
    setActionError(null);
    try {
      await api.post("/returns", { orderId: id, productId, reason: returnReason });
      setReturnFormFor(null);
      setReturnReason("");
      load();
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Failed to request return")
          : "Failed to request return";
      setActionError(message);
    }
  }

  if (error) {
    return (
      <div className="rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
        {error}
      </div>
    );
  }
  if (!order) {
    return <p className="text-ink-muted">Loading...</p>;
  }

  const productIdOf = (item: OrderView["items"][number]) =>
    typeof item.productId === "object" ? item.productId._id : (item.productId as unknown as string);

  const nextStatuses = nextValidStatuses(order.status);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">Order {order._id.slice(-8)}</h2>
        {order.status === "pending" && (
          <Link to={`/orders/${id}/edit`} className={buttonClasses("outline", "sm")}>
            <Pencil className="size-3.5" /> Edit Items
          </Link>
        )}
      </div>

      {actionError && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {actionError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <User className="size-3.5" /> Customer
          </p>
          <p className="mt-1 font-medium text-ink">{refLabel(order.customerId, "name")}</p>
        </Card>
        <Card>
          <p className="text-sm font-medium text-ink-muted">Sales Rep</p>
          <p className="mt-1 font-medium text-ink">{refLabel(order.userId, "name")}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Wallet className="size-3.5" /> Total / Profit
          </p>
          <p className="mt-1 font-medium text-ink">
            {formatCurrency(order.totalAmount)} / {formatCurrency(order.profit)}
          </p>
        </Card>
        <Card>
          <p className="text-sm font-medium text-ink-muted">Status</p>
          <div className="mt-1.5">
            <OrderStatusBadge status={order.status} />
          </div>
        </Card>
      </div>

      {nextStatuses.length > 0 && (
        <div className="mb-6 flex gap-2">
          {nextStatuses.map((s) => (
            <Button key={s} variant={s === "cancelled" ? "danger" : "primary"} size="sm" onClick={() => handleStatusChange(s)}>
              Mark as {s}
            </Button>
          ))}
        </div>
      )}

      <Card className="mb-6">
        <h3 className="mb-3 text-base font-semibold text-ink">Line Items</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2.5 font-semibold text-ink-muted">Product</th>
                <th className="py-2.5 font-semibold text-ink-muted">Qty</th>
                <th className="py-2.5 font-semibold text-ink-muted">Unit Price</th>
                <th className="py-2.5 font-semibold text-ink-muted">Discount</th>
                <th className="py-2.5 font-semibold text-ink-muted">Line Total</th>
                {order.status === "delivered" && <th className="py-2.5 font-semibold text-ink-muted">Return</th>}
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, i) => {
                const pid = productIdOf(item);
                const lineTotal = item.unitPrice * item.quantity * (1 - item.discount / 100);
                return (
                  <tr key={i} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                    <td className="py-2.5 font-medium text-ink">{productNames[pid] ?? pid}</td>
                    <td className="py-2.5 text-ink-muted">{item.quantity}</td>
                    <td className="py-2.5 text-ink-muted">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-2.5 text-ink-muted">{item.discount}%</td>
                    <td className="py-2.5 font-medium text-ink">{formatCurrency(lineTotal)}</td>
                    {order.status === "delivered" && (
                      <td className="py-2.5">
                        {returnFormFor === pid ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Reason"
                              value={returnReason}
                              onChange={(e) => setReturnReason(e.target.value)}
                              className="rounded-lg border border-border bg-surface px-2 py-1 text-xs text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                            />
                            <Button size="sm" onClick={() => handleRequestReturn(pid)}>
                              Submit
                            </Button>
                          </div>
                        ) : (
                          <Button variant="outline" size="sm" onClick={() => setReturnFormFor(pid)} icon={<RotateCcw className="size-3.5" />}>
                            Request Return
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 text-base font-semibold text-ink">Status History</h3>
        <ul className="space-y-2 text-sm">
          {order.statusHistory.map((h, i) => (
            <li key={i} className="flex items-center gap-2 text-ink-muted">
              <span className="size-1.5 rounded-full bg-primary-500" />
              <span className="font-semibold capitalize text-ink">{h.status}</span>
              <span>— {new Date(h.changedAt).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
