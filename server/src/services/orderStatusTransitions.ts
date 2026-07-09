import { OrderStatus } from "../types";

const FORWARD_FLOW: OrderStatus[] = ["pending", "processing", "shipped", "delivered"];

// "returned" is never set directly by a user-facing status update - it's a
// side effect of the returns/refund workflow finalizing a return.
export function isValidStatusTransition(current: OrderStatus, next: OrderStatus): boolean {
  if (current === next) return false;
  if (current === "delivered" || current === "cancelled" || current === "returned") return false;
  if (next === "returned") return false;
  if (next === "cancelled") return true;

  const currentIndex = FORWARD_FLOW.indexOf(current);
  const nextIndex = FORWARD_FLOW.indexOf(next);
  if (currentIndex === -1 || nextIndex === -1) return false;
  return nextIndex === currentIndex + 1;
}
