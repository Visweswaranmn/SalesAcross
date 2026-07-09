import { useEffect, useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import { Pagination } from "../components/Pagination";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { FilterBar } from "../components/ui/FilterBar";
import { formatCurrency } from "../utils/format";
import type { ReturnView, PaginatedResponse, ReturnStatus } from "../types";

const STATUS_OPTIONS: ReturnStatus[] = ["requested", "approved", "rejected", "refunded"];

const STATUS_TONE: Record<ReturnStatus, "neutral" | "info" | "danger" | "success"> = {
  requested: "neutral",
  approved: "info",
  rejected: "danger",
  refunded: "success",
};

export function Returns() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "sales_manager";

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [data, setData] = useState<PaginatedResponse<ReturnView> | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    api
      .get<PaginatedResponse<ReturnView>>("/returns", { params: { page, limit: 10, status: status || undefined } })
      .then((res) => setData(res.data))
      .catch(() => setError("Failed to load returns"));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  async function handleAction(id: string, action: "approve" | "reject" | "refund") {
    setError(null);
    try {
      await api.patch(`/returns/${id}/${action}`);
      load();
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Action failed")
          : "Action failed";
      setError(message);
    }
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Returns</h2>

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
          {STATUS_OPTIONS.map((s) => (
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

      {data && (
        <Card>
          {data.items.length === 0 ? (
            <EmptyState icon={<RotateCcw className="size-6" />} title="No returns found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Requested</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Product</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Reason</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Status</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Refund</th>
                    {canManage && <th className="py-2.5 font-semibold text-ink-muted">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r._id} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                      <td className="py-2.5 text-ink-muted">{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td className="py-2.5 text-ink">{typeof r.productId === "object" ? r.productId.name : ""}</td>
                      <td className="py-2.5 text-ink-muted">{r.reason}</td>
                      <td className="py-2.5">
                        <Badge tone={STATUS_TONE[r.status]}>
                          <span className="capitalize">{r.status}</span>
                        </Badge>
                      </td>
                      <td className="py-2.5 font-medium text-ink">{formatCurrency(r.refundAmount)}</td>
                      {canManage && (
                        <td className="py-2.5">
                          {r.status === "requested" && (
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleAction(r._id, "approve")} icon={<CheckCircle2 className="size-3.5" />}>
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleAction(r._id, "reject")}
                                icon={<XCircle className="size-3.5" />}
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                          {r.status === "approved" && (
                            <Button size="sm" onClick={() => handleAction(r._id, "refund")}>
                              Finalize Refund
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data.items.length > 0 && (
            <div className="mt-3">
              <Pagination pagination={data.pagination} onPageChange={setPage} />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
