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
import { ErrorBanner } from "../components/ui/ErrorBanner";
import { PageHeader } from "../components/ui/PageHeader";
import { SkeletonDetailPage } from "../components/ui/Skeleton";
import { extractErrorMessage } from "../utils/apiError";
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
      setDeleteError(extractErrorMessage(err, "Failed to delete product"));
    } finally {
      setIsDeleting(false);
      setIsConfirmOpen(false);
    }
  }

  if (error) {
    return <ErrorBanner message={error} />;
  }
  if (!product) {
    return <SkeletonDetailPage />;
  }

  const margin = product.sellPrice > 0 ? ((product.sellPrice - product.costPrice) / product.sellPrice) * 100 : 0;

  return (
    <div>
      <PageHeader
        title={product.name}
        actions={
          canManage && (
            <>
              <Link to={`/products/${id}/edit`} className={buttonClasses("outline", "sm")}>
                <Pencil className="size-3.5" /> Edit
              </Link>
              <Button variant="danger" size="sm" onClick={() => setIsConfirmOpen(true)} icon={<Trash2 className="size-3.5" />}>
                Delete
              </Button>
            </>
          )
        }
      />

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Delete product"
        description="Delete this product? This cannot be undone."
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setIsConfirmOpen(false)}
      />

      <ErrorBanner message={deleteError} className="mb-4" />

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
