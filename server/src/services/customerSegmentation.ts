import { Types } from "mongoose";
import { Order } from "../models/Order";
import { CustomerSegment } from "../types";

const VIP_LIFETIME_VALUE_THRESHOLD = Number(process.env.VIP_LIFETIME_VALUE_THRESHOLD) || 5000;
const AT_RISK_DAYS = Number(process.env.AT_RISK_DAYS) || 90;

export interface CustomerOrderStats {
  lifetimeValue: number;
  deliveredOrderCount: number;
  lastDeliveredAt: Date | null;
}

export async function getCustomerOrderStats(customerId: Types.ObjectId): Promise<CustomerOrderStats> {
  const [result] = await Order.aggregate([
    { $match: { customerId, status: "delivered" } },
    {
      $group: {
        _id: null,
        lifetimeValue: { $sum: "$totalAmount" },
        deliveredOrderCount: { $sum: 1 },
        lastDeliveredAt: { $max: "$orderDate" },
      },
    },
  ]);

  return {
    lifetimeValue: result?.lifetimeValue ?? 0,
    deliveredOrderCount: result?.deliveredOrderCount ?? 0,
    lastDeliveredAt: result?.lastDeliveredAt ?? null,
  };
}

// Simple, swappable rule: no delivered orders yet -> New; above the lifetime-value
// threshold -> VIP; no delivered order within the at-risk window -> At-risk;
// otherwise a customer with order history is Returning.
export function computeSegment(stats: CustomerOrderStats, now: Date = new Date()): CustomerSegment {
  if (stats.deliveredOrderCount === 0) return "New";
  if (stats.lifetimeValue >= VIP_LIFETIME_VALUE_THRESHOLD) return "VIP";

  const daysSinceLastDelivered = stats.lastDeliveredAt
    ? (now.getTime() - stats.lastDeliveredAt.getTime()) / (1000 * 60 * 60 * 24)
    : Infinity;

  if (daysSinceLastDelivered > AT_RISK_DAYS) return "At-risk";
  return "Returning";
}
