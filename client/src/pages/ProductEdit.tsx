import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/api";
import { ProductForm, type ProductFormValues } from "../components/ProductForm";
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { SkeletonForm } from "../components/ui/Skeleton";
import type { Product } from "../types";

export function ProductEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get<{ product: Product }>(`/products/${id}`)
      .then((res) => {
        if (!cancelled) setProduct(res.data.product);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load product");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleSubmit(values: ProductFormValues) {
    await api.put(`/products/${id}`, values);
    navigate(`/products/${id}`);
  }

  if (error) {
    return <ErrorBanner message={error} />;
  }

  if (!product) {
    return <SkeletonForm />;
  }

  return (
    <div>
      <h2 className="mb-5 text-lg font-bold text-ink">Edit Product</h2>
      <ProductForm
        initialValues={{
          name: product.name,
          sku: product.sku,
          categoryId: product.categoryId?._id,
          brandId: product.brandId?._id,
          costPrice: product.costPrice,
          sellPrice: product.sellPrice,
          stockQuantity: product.stockQuantity,
          reorderThreshold: product.reorderThreshold,
        }}
        submitLabel="Save Changes"
        onSubmit={handleSubmit}
      />
    </div>
  );
}
