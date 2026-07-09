import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Mail, MapPin, Pencil, Phone, Receipt, Trash2, Wallet } from "lucide-react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Pagination } from "../components/Pagination";
import { SegmentBadge } from "../components/SegmentBadge";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Button, buttonClasses } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { formatCurrency, formatNumber } from "../utils/format";
import type { Customer, OrderView, PaginatedResponse } from "../types";

interface CustomerProfileResponse {
  customer: Customer;
  lifetimeValue: number;
  deliveredOrderCount: number;
}

export function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const canManage = user?.role === "admin" || user?.role === "sales_manager";

  const [profile, setProfile] = useState<CustomerProfileResponse | null>(null);
  const [orders, setOrders] = useState<PaginatedResponse<OrderView> | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadProfile = useCallback(() => {
    api
      .get<CustomerProfileResponse>(`/customers/${id}`)
      .then((res) => setProfile(res.data))
      .catch(() => setError("Failed to load customer"));
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<PaginatedResponse<OrderView>>(`/customers/${id}/orders`, { params: { page, limit: 5 } })
      .then((res) => {
        if (!cancelled) setOrders(res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load purchase history");
      });
    return () => {
      cancelled = true;
    };
  }, [id, page]);

  async function handleDelete() {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await api.delete(`/customers/${id}`);
      showToast("Customer deleted");
      navigate("/customers");
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Failed to delete customer")
          : "Failed to delete customer";
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
      setIsConfirmOpen(false);
    }
  }

  if (error) {
    return (
      <div className="rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
        {error}
      </div>
    );
  }

  if (!profile) {
    return <p className="text-ink-muted">Loading...</p>;
  }

  const { customer, lifetimeValue, deliveredOrderCount } = profile;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">{customer.name}</h2>
        {canManage && (
          <div className="flex gap-2">
            <Link to={`/customers/${id}/edit`} className={buttonClasses("outline", "sm")}>
              <Pencil className="size-3.5" /> Edit
            </Link>
            <Button variant="danger" size="sm" onClick={() => setIsConfirmOpen(true)} icon={<Trash2 className="size-3.5" />}>
              Delete
            </Button>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Delete customer"
        description="Delete this customer? This cannot be undone."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setIsConfirmOpen(false)}
      />

      {deleteError && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {deleteError}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-sm font-medium text-ink-muted">Segment</p>
          <div className="mt-2">
            <SegmentBadge segment={customer.segment} />
          </div>
        </Card>
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Wallet className="size-3.5" /> Lifetime Value
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatCurrency(lifetimeValue)}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Receipt className="size-3.5" /> Delivered Orders
          </p>
          <p className="mt-1 text-2xl font-bold text-ink">{formatNumber(deliveredOrderCount)}</p>
        </Card>
        <Card>
          <p className="text-sm font-medium text-ink-muted">Contact</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink">
            <Mail className="size-3.5 text-ink-subtle" /> {customer.email}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink">
            <Phone className="size-3.5 text-ink-subtle" /> {customer.phone}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink">
            <MapPin className="size-3.5 text-ink-subtle" /> {customer.region}
          </p>
        </Card>
      </div>

      <Card>
        <h3 className="mb-3 text-base font-semibold text-ink">Purchase History</h3>
        {!orders ? (
          <p className="text-sm text-ink-muted">Loading...</p>
        ) : orders.items.length === 0 ? (
          <EmptyState icon={<Receipt className="size-6" />} title="No orders yet" />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2.5 font-semibold text-ink-muted">Date</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Status</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Items</th>
                    <th className="py-2.5 font-semibold text-ink-muted">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.items.map((o) => (
                    <tr key={o._id} className="border-b border-border transition-colors last:border-0 hover:bg-surface-hover">
                      <td className="py-2.5 text-ink">{new Date(o.orderDate).toLocaleDateString()}</td>
                      <td className="py-2.5 capitalize text-ink-muted">{o.status}</td>
                      <td className="py-2.5 text-ink-muted">{o.items.length}</td>
                      <td className="py-2.5 font-medium text-ink">{formatCurrency(o.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3">
              <Pagination pagination={orders.pagination} onPageChange={setPage} />
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
