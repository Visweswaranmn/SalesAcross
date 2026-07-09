import { Types } from "mongoose";
import { Order } from "../models/Order";
import { Product } from "../models/Product";
import { User } from "../models/User";
import { SalesTarget } from "../models/SalesTarget";
import { Notification, NotificationType } from "../models/Notification";

const LOW_SALES_THRESHOLD_PCT = Number(process.env.LOW_SALES_THRESHOLD_PCT) || 20;
const LOW_SALES_WINDOW_DAYS = Number(process.env.LOW_SALES_WINDOW_DAYS) || 7;
const HIGH_PERFORMING_TOP_N = Number(process.env.HIGH_PERFORMING_TOP_N) || 5;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

async function getManagementUserIds(): Promise<Types.ObjectId[]> {
  return User.find({ role: { $in: ["admin", "sales_manager"] } }).distinct("_id");
}

// Creates a notification for each recipient unless one with the same dedupeKey already
// exists, so this is safe to call repeatedly (e.g. every cron tick) without spamming.
async function notifyOnce(
  recipients: Types.ObjectId[],
  type: NotificationType,
  message: string,
  dedupeKeyBase: string
): Promise<number> {
  let created = 0;
  for (const userId of recipients) {
    const dedupeKey = `${dedupeKeyBase}:${userId}`;
    const existing = await Notification.findOne({ dedupeKey });
    if (existing) continue;
    try {
      await Notification.create({ userId, type, message, dedupeKey });
      created++;
    } catch {
      // Unique index race (two ticks overlapping) - safe to ignore, the other write won.
    }
  }
  return created;
}

async function sumRevenue(from: Date, to: Date): Promise<number> {
  const [result] = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    { $group: { _id: null, revenue: { $sum: "$totalAmount" } } },
  ]);
  return result?.revenue ?? 0;
}

export async function checkLowSalesAlert(): Promise<number> {
  const now = new Date();
  const windowMs = LOW_SALES_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const currentFrom = new Date(now.getTime() - windowMs);
  const priorFrom = new Date(currentFrom.getTime() - windowMs);
  const priorTo = new Date(currentFrom.getTime() - 1);

  const [currentRevenue, priorRevenue] = await Promise.all([
    sumRevenue(currentFrom, now),
    sumRevenue(priorFrom, priorTo),
  ]);

  if (priorRevenue <= 0) return 0;
  const dropPct = ((priorRevenue - currentRevenue) / priorRevenue) * 100;
  if (dropPct < LOW_SALES_THRESHOLD_PCT) return 0;

  const recipients = await getManagementUserIds();
  const message = `Revenue dropped ${dropPct.toFixed(1)}% over the last ${LOW_SALES_WINDOW_DAYS} days (from $${priorRevenue.toFixed(2)} to $${currentRevenue.toFixed(2)}).`;
  return notifyOnce(recipients, "low_sales", message, `low_sales:${todayKey()}`);
}

export async function checkTargetAchievement(): Promise<number> {
  const period = currentMonthKey();
  const targets = await SalesTarget.find({ period });
  if (targets.length === 0) return 0;

  const from = new Date(`${period}-01T00:00:00.000Z`);
  const to = new Date();

  let created = 0;
  for (const target of targets) {
    const [result] = await Order.aggregate([
      { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered", userId: target.userId } },
      { $group: { _id: null, revenue: { $sum: "$totalAmount" } } },
    ]);
    const repRevenue = result?.revenue ?? 0;
    if (target.targetAmount <= 0 || repRevenue < target.targetAmount) continue;

    const achievementPct = (repRevenue / target.targetAmount) * 100;
    const message = `You've reached ${achievementPct.toFixed(0)}% of your sales target for ${period}.`;
    created += await notifyOnce([target.userId], "target_achieved", message, `target_achieved:${period}`);
  }
  return created;
}

export async function checkHighPerformingProducts(): Promise<number> {
  const period = currentMonthKey();
  const from = new Date(`${period}-01T00:00:00.000Z`);
  const to = new Date();

  const topProducts = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.productId",
        revenue: {
          $sum: {
            $multiply: ["$items.unitPrice", "$items.quantity", { $subtract: [1, { $divide: ["$items.discount", 100] }] }],
          },
        },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: HIGH_PERFORMING_TOP_N },
    { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
    { $unwind: "$product" },
  ]);

  if (topProducts.length === 0) return 0;
  const recipients = await getManagementUserIds();

  let created = 0;
  for (const entry of topProducts) {
    const message = `${entry.product.name} entered the top ${HIGH_PERFORMING_TOP_N} products by revenue for ${period} ($${entry.revenue.toFixed(2)}).`;
    created += await notifyOnce(recipients, "high_performing_product", message, `high_performing_product:${entry._id}:${period}`);
  }
  return created;
}

export async function checkLowInventory(): Promise<number> {
  const lowStockProducts = await Product.find({ $expr: { $lte: ["$stockQuantity", "$reorderThreshold"] } });
  if (lowStockProducts.length === 0) return 0;

  const recipients = await getManagementUserIds();
  let created = 0;
  for (const product of lowStockProducts) {
    const message = `${product.name} (SKU ${product.sku}) is low on stock: ${product.stockQuantity} remaining (reorder threshold ${product.reorderThreshold}).`;
    created += await notifyOnce(recipients, "low_inventory", message, `low_inventory:${product._id}:${todayKey()}`);
  }
  return created;
}

export async function runNotificationChecks(): Promise<{
  lowSales: number;
  targetAchieved: number;
  highPerformingProducts: number;
  lowInventory: number;
}> {
  const [lowSales, targetAchieved, highPerformingProducts, lowInventory] = await Promise.all([
    checkLowSalesAlert(),
    checkTargetAchievement(),
    checkHighPerformingProducts(),
    checkLowInventory(),
  ]);
  return { lowSales, targetAchieved, highPerformingProducts, lowInventory };
}
