import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/api";
import { CustomerForm, type CustomerFormValues } from "../components/CustomerForm";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { SkeletonForm } from "../components/ui/Skeleton";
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

  if (error) {
    return <ErrorBanner message={error} />;
  }

  if (!customer) {
    return <SkeletonForm />;
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Edit Customer</h2>
      <CustomerForm
        initialValues={{ name: customer.name, email: customer.email, phone: customer.phone, region: customer.region }}
        submitLabel="Save Changes"
        onSubmit={handleSubmit}
      />
    </div>
  );
}
