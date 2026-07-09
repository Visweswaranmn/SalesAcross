import { useEffect, useState } from "react";
import { PlusCircle, Trash2 } from "lucide-react";
import api from "../api/api";
import { formatCurrency } from "../utils/format";
import type { Product, PaginatedResponse } from "../types";
import { Button } from "./ui/Button";
import { Tooltip } from "./ui/Tooltip";

export interface OrderLineDraft {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

interface OrderItemsEditorProps {
  lines: OrderLineDraft[];
  onChange: (lines: OrderLineDraft[]) => void;
}

export function OrderItemsEditor({ lines, onChange }: OrderItemsEditorProps) {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    api.get<PaginatedResponse<Product>>("/products", { params: { limit: 100 } }).then((res) => {
      setProducts(res.data.items);
    });
  }, []);

  function addLine() {
    const first = products[0];
    onChange([...lines, { productId: first?._id ?? "", quantity: 1, unitPrice: first?.sellPrice ?? 0, discount: 0 }]);
  }

  function updateLine(index: number, patch: Partial<OrderLineDraft>) {
    const next = lines.slice();
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  function handleProductChange(index: number, productId: string) {
    const product = products.find((p) => p._id === productId);
    updateLine(index, { productId, unitPrice: product?.sellPrice ?? 0 });
  }

  function removeLine(index: number) {
    onChange(lines.filter((_, i) => i !== index));
  }

  const estimatedTotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity * (1 - l.discount / 100), 0);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2 font-semibold text-ink-muted">Product</th>
              <th className="py-2 font-semibold text-ink-muted">Qty</th>
              <th className="py-2 font-semibold text-ink-muted">Unit Price</th>
              <th className="py-2 font-semibold text-ink-muted">Discount %</th>
              <th className="py-2 font-semibold text-ink-muted"></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, i) => (
              <tr key={i} className="border-b border-border last:border-0">
                <td className="py-2 pr-2">
                  <select
                    value={line.productId}
                    onChange={(e) => handleProductChange(i, e.target.value)}
                    aria-label="Product"
                    className="w-full rounded-lg border border-border bg-surface px-2 py-1.5 text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  >
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                    aria-label="Quantity"
                    className="w-20 rounded-lg border border-border bg-surface px-2 py-1.5 text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) => updateLine(i, { unitPrice: Number(e.target.value) })}
                    aria-label="Unit price"
                    className="w-24 rounded-lg border border-border bg-surface px-2 py-1.5 text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={line.discount}
                    onChange={(e) => updateLine(i, { discount: Number(e.target.value) })}
                    aria-label="Discount percent"
                    className="w-20 rounded-lg border border-border bg-surface px-2 py-1.5 text-ink focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </td>
                <td className="py-2">
                  <Tooltip content="Remove line item">
                    <button
                      type="button"
                      onClick={() => removeLine(i)}
                      className="rounded-lg p-1.5 text-ink-subtle hover:bg-danger-50 hover:text-danger-600 dark:hover:bg-danger-500/10"
                      aria-label="Remove line item"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </Tooltip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={addLine}
        disabled={products.length === 0}
        icon={<PlusCircle className="size-3.5" />}
        className="mt-3"
      >
        Add Line Item
      </Button>

      <p className="mt-4 text-sm font-semibold text-ink">Estimated total: {formatCurrency(estimatedTotal)}</p>
    </div>
  );
}
