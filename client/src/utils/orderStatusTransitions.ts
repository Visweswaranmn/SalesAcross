// Mirrors /server/src/services/orderStatusTransitions.ts - used only to decide which
// action buttons to show; the server is the authoritative source of truth.
import type { OrderStatus } from "../types";

const FORWARD_FLOW: OrderStatus[] = ["pending", "processing", "shipped", "delivered"];

export function nextValidStatuses(current: OrderStatus): OrderStatus[] {
  if (current === "delivered" || current === "cancelled" || current === "returned") return [];
  const options: OrderStatus[] = ["cancelled"];
  const currentIndex = FORWARD_FLOW.indexOf(current);
  if (currentIndex !== -1 && currentIndex + 1 < FORWARD_FLOW.length) {
    options.unshift(FORWARD_FLOW[currentIndex + 1]);
  }
  return options;
}
