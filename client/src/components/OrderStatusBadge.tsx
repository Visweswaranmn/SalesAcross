import type { OrderStatus } from "../types";
import { Badge } from "./ui/Badge";

const STATUS_TONE: Record<OrderStatus, "neutral" | "info" | "primary" | "success" | "danger" | "warning"> = {
  pending: "neutral",
  processing: "info",
  shipped: "primary",
  delivered: "success",
  cancelled: "danger",
  returned: "warning",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={STATUS_TONE[status]}>
      <span className="capitalize">{status}</span>
    </Badge>
  );
}
