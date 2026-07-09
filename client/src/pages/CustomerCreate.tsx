import { useNavigate } from "react-router-dom";
import api from "../api/api";
import { CustomerForm, type CustomerFormValues } from "../components/CustomerForm";
import type { Customer } from "../types";

export function CustomerCreate() {
  const navigate = useNavigate();

  async function handleSubmit(values: CustomerFormValues) {
    const res = await api.post<{ customer: Customer }>("/customers", values);
    navigate(`/customers/${res.data.customer._id}`);
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Add Customer</h2>
      <CustomerForm submitLabel="Create Customer" onSubmit={handleSubmit} />
    </div>
  );
}
