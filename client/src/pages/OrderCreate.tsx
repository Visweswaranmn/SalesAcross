import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import { OrderItemsEditor, type OrderLineDraft } from "../components/OrderItemsEditor";
import { Card } from "../components/ui/Card";
import { Select } from "../components/ui/Select";
import { Button } from "../components/ui/Button";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { Skeleton } from "../components/ui/Skeleton";
import { extractErrorMessage } from "../utils/apiError";
import type { Customer, PaginatedResponse, OrderView } from "../types";

export function OrderCreate() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [lines, setLines] = useState<OrderLineDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api
      .get<PaginatedResponse<Customer>>("/customers", { params: { limit: 100 } })
      .then((res) => {
        setCustomers(res.data.items);
        if (res.data.items.length > 0) setCustomerId(res.data.items[0]._id);
      })
      .catch((err) => setError(extractErrorMessage(err, "Failed to load customers")))
      .finally(() => setIsLoadingCustomers(false));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (lines.length === 0) {
      setError("Add at least one line item");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<{ order: OrderView }>("/orders", { customerId, items: lines });
      navigate(`/orders/${res.data.order._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to create order"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Create Order</h2>

      <Card>
        <form onSubmit={handleSubmit}>
          <ErrorBanner message={error} animated className="mb-4" />

          <div className="max-w-sm">
            {isLoadingCustomers ? (
              <div>
                <Skeleton className="mb-1.5 h-3.5 w-20" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <Select label="Customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </Select>
            )}
          </div>

          <div className="mt-6">
            <OrderItemsEditor lines={lines} onChange={setLines} />
          </div>

          <Button type="submit" isLoading={isSubmitting} disabled={!customerId} className="mt-6">
            {isSubmitting ? "Creating..." : "Create Order"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
