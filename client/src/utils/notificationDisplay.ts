import { Bell, PackageX, Target, TrendingDown, TrendingUp } from "lucide-react";
import type { NotificationType } from "../types";

export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  low_sales: "Low Sales",
  target_achieved: "Target Achieved",
  high_performing_product: "High-Performing Product",
  low_inventory: "Low Inventory",
};

export const NOTIFICATION_TYPE_ICONS: Record<NotificationType, typeof Bell> = {
  low_sales: TrendingDown,
  target_achieved: Target,
  high_performing_product: TrendingUp,
  low_inventory: PackageX,
};

export const NOTIFICATION_TYPE_TONE: Record<NotificationType, "danger" | "success" | "primary" | "warning"> = {
  low_sales: "danger",
  target_achieved: "success",
  high_performing_product: "primary",
  low_inventory: "warning",
};
