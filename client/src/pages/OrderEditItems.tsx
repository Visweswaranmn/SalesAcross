import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/api";
import { OrderItemsEditor, type OrderLineDraft } from "../components/OrderItemsEditor";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import type { OrderView } from "../types";

export function OrderEditItems() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lines, setLines] = useState<OrderLineDraft[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<{ order: OrderView }>(`/orders/${id}`)
      .then((res) => {
        setLines(
          res.data.order.items.map((item) => ({
            productId: typeof item.productId === "object" ? item.productId._id : (item.productId as unknown as string),
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
          }))
        );
        setLoaded(true);
      })
      .catch(() => setError("Failed to load order"));
  }, [id]);

  async function handleSubmit() {
    setError(null);
    if (lines.length === 0) {
      setError("Add at least one line item");
      return;
    }
    setIsSubmitting(true);
    try {
      await api.put(`/orders/${id}/items`, { items: lines });
      navigate(`/orders/${id}`);
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Failed to update order")
          : "Failed to update order";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Edit Order Items</h2>
      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}
      {loaded && (
        <Card>
          <OrderItemsEditor lines={lines} onChange={setLines} />
          <Button onClick={handleSubmit} isLoading={isSubmitting} className="mt-6">
            {isSubmitting ? "Saving..." : "Save Changes"}
          </Button>
        </Card>
      )}
    </div>
  );
}
