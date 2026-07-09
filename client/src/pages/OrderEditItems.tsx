import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/api";
import { OrderItemsEditor, type OrderLineDraft } from "../components/OrderItemsEditor";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { SkeletonForm } from "../components/ui/Skeleton";
import { extractErrorMessage } from "../utils/apiError";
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
      .catch((err) => setError(extractErrorMessage(err, "Failed to load order")));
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
      setError(extractErrorMessage(err, "Failed to update order"));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (error && !loaded) {
    return <ErrorBanner message={error} />;
  }

  if (!loaded) {
    return <SkeletonForm />;
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Edit Order Items</h2>
      <ErrorBanner message={error} className="mb-4" />
      <Card>
        <OrderItemsEditor lines={lines} onChange={setLines} />
        <Button onClick={handleSubmit} isLoading={isSubmitting} className="mt-6">
          {isSubmitting ? "Saving..." : "Save Changes"}
        </Button>
      </Card>
    </div>
  );
}
