import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import api from "../api/api";
import type { Category, Brand } from "../types";
import { Card } from "./ui/Card";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";
import { Button } from "./ui/Button";

export interface ProductFormValues {
  name: string;
  sku: string;
  categoryId: string;
  brandId: string;
  costPrice: number;
  sellPrice: number;
  stockQuantity: number;
  reorderThreshold: number;
}

interface ProductFormProps {
  initialValues?: Partial<ProductFormValues>;
  submitLabel: string;
  onSubmit: (values: ProductFormValues) => Promise<void>;
}

export function ProductForm({ initialValues, submitLabel, onSubmit }: ProductFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  const [name, setName] = useState(initialValues?.name ?? "");
  const [sku, setSku] = useState(initialValues?.sku ?? "");
  const [categoryId, setCategoryId] = useState(initialValues?.categoryId ?? "");
  const [brandId, setBrandId] = useState(initialValues?.brandId ?? "");
  const [costPrice, setCostPrice] = useState(initialValues?.costPrice ?? 0);
  const [sellPrice, setSellPrice] = useState(initialValues?.sellPrice ?? 0);
  const [stockQuantity, setStockQuantity] = useState(initialValues?.stockQuantity ?? 0);
  const [reorderThreshold, setReorderThreshold] = useState(initialValues?.reorderThreshold ?? 10);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.get<{ items: Category[] }>("/categories"), api.get<{ items: Brand[] }>("/brands")]).then(
      ([catRes, brandRes]) => {
        setCategories(catRes.data.items);
        setBrands(brandRes.data.items);
        if (!categoryId && catRes.data.items.length > 0) setCategoryId(catRes.data.items[0]._id);
        if (!brandId && brandRes.data.items.length > 0) setBrandId(brandRes.data.items[0]._id);
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), sku: sku.trim(), categoryId, brandId, costPrice, sellPrice, stockQuantity, reorderThreshold });
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Something went wrong")
          : "Something went wrong";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="SKU" required value={sku} onChange={(e) => setSku(e.target.value)} />

        <Select label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </Select>

        <Select label="Brand" value={brandId} onChange={(e) => setBrandId(e.target.value)}>
          {brands.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name}
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Cost Price"
            type="number"
            min={0}
            step="0.01"
            required
            value={costPrice}
            onChange={(e) => setCostPrice(Number(e.target.value))}
          />
          <Input
            label="Sell Price"
            type="number"
            min={0}
            step="0.01"
            required
            value={sellPrice}
            onChange={(e) => setSellPrice(Number(e.target.value))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Stock Quantity"
            type="number"
            min={0}
            required
            value={stockQuantity}
            onChange={(e) => setStockQuantity(Number(e.target.value))}
          />
          <Input
            label="Reorder Threshold"
            type="number"
            min={0}
            required
            value={reorderThreshold}
            onChange={(e) => setReorderThreshold(Number(e.target.value))}
          />
        </div>

        <Button type="submit" isLoading={isSubmitting} disabled={!categoryId || !brandId} className="w-full">
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </form>
    </Card>
  );
}
