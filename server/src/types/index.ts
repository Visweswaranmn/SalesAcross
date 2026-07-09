export type Role = "admin" | "sales_manager" | "sales_executive";

export const ROLES: Role[] = ["admin", "sales_manager", "sales_executive"];

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

export type CustomerSegment = "New" | "Returning" | "VIP" | "At-risk";

export const CUSTOMER_SEGMENTS: CustomerSegment[] = ["New", "Returning", "VIP", "At-risk"];

export const REGIONS = ["North", "South", "East", "West", "Central"] as const;
export type Region = (typeof REGIONS)[number];

export interface AccessTokenPayload {
  sub: string;
  role: Role;
  name: string;
  email: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenVersion: number;
}
