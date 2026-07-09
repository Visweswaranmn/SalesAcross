import { useNavigate } from "react-router-dom";
import api from "../api/api";
import { ProductForm, type ProductFormValues } from "../components/ProductForm";
import type { Product } from "../types";

export function ProductCreate() {
  const navigate = useNavigate();

  async function handleSubmit(values: ProductFormValues) {
    const res = await api.post<{ product: Product }>("/products", values);
    navigate(`/products/${res.data.product._id}`);
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Add Product</h2>
      <ProductForm submitLabel="Create Product" onSubmit={handleSubmit} />
    </div>
  );
}
