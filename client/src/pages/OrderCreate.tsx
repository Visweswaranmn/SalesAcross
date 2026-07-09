import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import api from "../api/api";
import { OrderItemsEditor, type OrderLineDraft } from "../components/OrderItemsEditor";
import { Card } from "../components/ui/Card";
import { Select } from "../components/ui/Select";
import { Button } from "../components/ui/Button";
import type { Customer, PaginatedResponse, OrderView } from "../types";

export function OrderCreate() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState<OrderLineDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.get<PaginatedResponse<Customer>>("/customers", { params: { limit: 100 } }).then((res) => {
      setCustomers(res.data.items);
      if (res.data.items.length > 0) setCustomerId(res.data.items[0]._id);
    });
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
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Failed to create order")
          : "Failed to create order";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Create Order</h2>

      <Card>
        <form onSubmit={handleSubmit}>
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 overflow-hidden rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="max-w-sm">
            <Select label="Customer" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.email})
                </option>
              ))}
            </Select>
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
