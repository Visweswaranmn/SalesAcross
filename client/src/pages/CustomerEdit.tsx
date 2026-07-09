import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/api";
import { CustomerForm, type CustomerFormValues } from "../components/CustomerForm";
import type { Customer } from "../types";

export function CustomerEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ customer: Customer }>(`/customers/${id}`)
      .then((res) => {
        if (!cancelled) setCustomer(res.data.customer);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load customer");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleSubmit(values: CustomerFormValues) {
    await api.put(`/customers/${id}`, values);
    navigate(`/customers/${id}`);
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Edit Customer</h2>
      {error && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {error}
        </div>
      )}
      {customer && (
        <CustomerForm
          initialValues={{ name: customer.name, email: customer.email, phone: customer.phone, region: customer.region }}
          submitLabel="Save Changes"
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
