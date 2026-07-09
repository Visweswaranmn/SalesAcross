import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, Boxes, Pencil, Tag, Trash2, Wallet } from "lucide-react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Button, buttonClasses } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { formatCurrency, formatNumber } from "../utils/format";
import type { Product } from "../types";

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const canManage = user?.role === "admin" || user?.role === "sales_manager";

  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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

  async function handleDelete() {
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await api.delete(`/products/${id}`);
      showToast("Product deleted");
      navigate("/products");
    } catch (err) {
      const message =
        err && typeof err === "object" && "response" in err
          ? // @ts-expect-error - narrow axios error shape at runtime
            (err.response?.data?.error ?? "Failed to delete product")
          : "Failed to delete product";
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
      setIsConfirmOpen(false);
    }
  }

  if (error) {
    return (
      <div className="rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
        {error}
      </div>
    );
  }
  if (!product) {
    return <p className="text-ink-muted">Loading...</p>;
  }

  const margin = product.sellPrice > 0 ? ((product.sellPrice - product.costPrice) / product.sellPrice) * 100 : 0;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">{product.name}</h2>
        {canManage && (
          <div className="flex gap-2">
            <Link to={`/products/${id}/edit`} className={buttonClasses("outline", "sm")}>
              <Pencil className="size-3.5" /> Edit
            </Link>
            <Button variant="danger" size="sm" onClick={() => setIsConfirmOpen(true)} icon={<Trash2 className="size-3.5" />}>
              Delete
            </Button>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Delete product"
        description="Delete this product? This cannot be undone."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setIsConfirmOpen(false)}
      />

      {deleteError && (
        <div className="mb-4 rounded-xl bg-danger-50 px-3 py-2.5 text-sm font-medium text-danger-700 dark:bg-danger-500/10 dark:text-danger-500">
          {deleteError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-sm font-medium text-ink-muted">SKU</p>
          <p className="mt-1 text-lg font-bold text-ink">{product.sku}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Tag className="size-3.5" /> Category / Brand
          </p>
          <p className="mt-2 text-sm text-ink">{product.categoryId?.name}</p>
          <p className="text-sm text-ink-muted">{product.brandId?.name}</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Wallet className="size-3.5" /> Pricing
          </p>
          <p className="mt-2 text-sm text-ink">Cost: {formatCurrency(product.costPrice)}</p>
          <p className="text-sm text-ink">Sell: {formatCurrency(product.sellPrice)}</p>
          <p className="text-sm text-ink-muted">Margin: {margin.toFixed(1)}%</p>
        </Card>
        <Card>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-muted">
            <Boxes className="size-3.5" /> Inventory
          </p>
          <p className="mt-2 text-lg font-bold text-ink">{formatNumber(product.stockQuantity)} in stock</p>
          <p className="text-sm text-ink-muted">Reorder at {formatNumber(product.reorderThreshold)}</p>
          {product.isLowStock && (
            <div className="mt-2">
              <Badge tone="warning" icon={<AlertTriangle className="size-3" />}>
                Needs reorder
              </Badge>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
