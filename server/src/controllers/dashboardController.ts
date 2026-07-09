import { Request, Response } from "express";
import { Types, PipelineStage } from "mongoose";
import { Order } from "../models/Order";
import { Customer } from "../models/Customer";
import { parseDateRange, previousPeriod, currentCalendarMonthRange, DateRange } from "../utils/dateRange";

function baseMatch(range: DateRange, userScope?: Types.ObjectId): Record<string, unknown> {
  const match: Record<string, unknown> = { orderDate: { $gte: range.from, $lte: range.to } };
  if (userScope) match.userId = userScope;
  return match;
}

async function sumDeliveredRevenueAndProfit(range: DateRange, userScope?: Types.ObjectId) {
  const result = await Order.aggregate([
    { $match: { ...baseMatch(range, userScope), status: "delivered" } },
    { $group: { _id: null, revenue: { $sum: "$totalAmount" }, profit: { $sum: "$profit" } } },
  ]);
  return { revenue: result[0]?.revenue ?? 0, profit: result[0]?.profit ?? 0 };
}

async function topProductsByRevenue(range: DateRange, userScope: Types.ObjectId | undefined, limit: number) {
  const pipeline: PipelineStage[] = [
    { $match: { ...baseMatch(range, userScope), status: "delivered" } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.productId",
        revenue: {
          $sum: {
            $multiply: [
              "$items.unitPrice",
              "$items.quantity",
              { $subtract: [1, { $divide: ["$items.discount", 100] }] },
            ],
          },
        },
        unitsSold: { $sum: "$items.quantity" },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: limit },
    { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
    { $unwind: "$product" },
    {
      $project: {
        _id: 0,
        productId: "$_id",
        name: "$product.name",
        revenue: { $round: ["$revenue", 2] },
        unitsSold: 1,
      },
    },
  ];
  return Order.aggregate(pipeline);
}

export async function getDashboardKpis(req: Request, res: Response): Promise<void> {
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const userScope = req.user.role === "sales_executive" ? new Types.ObjectId(req.user.sub) : undefined;
  const prevRange = previousPeriod(range);
  const monthRange = currentCalendarMonthRange();

  const [current, previous, month, totalOrders, totalCustomers, newCustomers, topProducts] = await Promise.all([
    sumDeliveredRevenueAndProfit(range, userScope),
    sumDeliveredRevenueAndProfit(prevRange, userScope),
    sumDeliveredRevenueAndProfit(monthRange, userScope),
    Order.countDocuments(baseMatch(range, userScope)),
    Customer.countDocuments({}),
    Customer.countDocuments({ createdAt: { $gte: range.from, $lte: range.to } }),
    topProductsByRevenue(range, userScope, 5),
  ]);

  const salesGrowth =
    previous.revenue > 0 ? Number((((current.revenue - previous.revenue) / previous.revenue) * 100).toFixed(2)) : null;

  res.status(200).json({
    range: { from: range.from, to: range.to },
    totalRevenue: current.revenue,
    totalOrders,
    profit: current.profit,
    totalCustomers,
    newCustomers,
    salesGrowth,
    monthlySales: month.revenue,
    topProducts,
  });
}
