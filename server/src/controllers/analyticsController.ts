import { Request, Response } from "express";
import { PipelineStage } from "mongoose";
import { Order } from "../models/Order";
import { parseDateRange } from "../utils/dateRange";
import { generateDayKeys, generateMonthKeys, trailingMovingAverage } from "../utils/dateBuckets";

const METRICS = ["monthlySales", "dailySales", "category", "region", "revenueTrend", "profitTrend", "topCustomers"] as const;
type Metric = (typeof METRICS)[number];

export async function getMonthlySalesSeries(monthsBack = 12): Promise<{ month: string; revenue: number }[]> {
  const months = generateMonthKeys(monthsBack);
  const from = new Date(`${months[0]}-01T00:00:00.000Z`);

  const results = await Order.aggregate([
    { $match: { orderDate: { $gte: from }, status: "delivered" } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$orderDate" } },
        revenue: { $sum: "$totalAmount" },
      },
    },
  ]);
  const byMonth = new Map(results.map((r) => [r._id as string, r.revenue as number]));

  return months.map((month) => ({ month, revenue: Math.round((byMonth.get(month) ?? 0) * 100) / 100 }));
}

async function getDailySales(): Promise<{ date: string; revenue: number }[]> {
  const to = new Date();
  const from = new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  const days = generateDayKeys(from, to);

  const results = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } },
        revenue: { $sum: "$totalAmount" },
      },
    },
  ]);
  const byDay = new Map(results.map((r) => [r._id as string, r.revenue as number]));

  return days.map((date) => ({ date, revenue: Math.round((byDay.get(date) ?? 0) * 100) / 100 }));
}

async function getSalesByCategory(from: Date, to: Date) {
  const pipeline: PipelineStage[] = [
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    { $unwind: "$items" },
    { $lookup: { from: "products", localField: "items.productId", foreignField: "_id", as: "product" } },
    { $unwind: "$product" },
    {
      $group: {
        _id: "$product.categoryId",
        revenue: {
          $sum: {
            $multiply: ["$items.unitPrice", "$items.quantity", { $subtract: [1, { $divide: ["$items.discount", 100] }] }],
          },
        },
      },
    },
    { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
    { $unwind: "$category" },
    { $project: { _id: 0, categoryId: "$_id", name: "$category.name", revenue: { $round: ["$revenue", 2] } } },
    { $sort: { revenue: -1 } },
  ];
  return Order.aggregate(pipeline);
}

async function getSalesByRegion(from: Date, to: Date) {
  const pipeline: PipelineStage[] = [
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } },
    { $unwind: "$customer" },
    { $group: { _id: "$customer.region", revenue: { $sum: "$totalAmount" } } },
    { $project: { _id: 0, region: "$_id", revenue: { $round: ["$revenue", 2] } } },
    { $sort: { region: 1 } },
  ];
  return Order.aggregate(pipeline);
}

export async function getRevenueTrendSeries(from: Date, to: Date) {
  const days = generateDayKeys(from, to);
  const results = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } }, revenue: { $sum: "$totalAmount" } } },
  ]);
  const byDay = new Map(results.map((r) => [r._id as string, r.revenue as number]));
  const revenues = days.map((d) => Math.round((byDay.get(d) ?? 0) * 100) / 100);
  const movingAverage = trailingMovingAverage(revenues, 7);

  return days.map((date, i) => ({ date, revenue: revenues[i], movingAverage: movingAverage[i] }));
}

async function getProfitTrend(from: Date, to: Date) {
  const days = generateDayKeys(from, to);
  const results = await Order.aggregate([
    { $match: { orderDate: { $gte: from, $lte: to }, status: "delivered" } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } }, profit: { $sum: "$profit" } } },
  ]);
  const byDay = new Map(results.map((r) => [r._id as string, r.profit as number]));

  return days.map((date) => ({ date, profit: Math.round((byDay.get(date) ?? 0) * 100) / 100 }));
}

async function getTopCustomers() {
  const pipeline: PipelineStage[] = [
    { $match: { status: "delivered" } },
    { $group: { _id: "$customerId", lifetimeValue: { $sum: "$totalAmount" } } },
    { $sort: { lifetimeValue: -1 } },
    { $limit: 10 },
    { $lookup: { from: "customers", localField: "_id", foreignField: "_id", as: "customer" } },
    { $unwind: "$customer" },
    { $project: { _id: 0, customerId: "$_id", name: "$customer.name", lifetimeValue: { $round: ["$lifetimeValue", 2] } } },
  ];
  return Order.aggregate(pipeline);
}

export async function getAnalytics(req: Request, res: Response): Promise<void> {
  const metric = req.query.metric;
  if (typeof metric !== "string" || !METRICS.includes(metric as Metric)) {
    res.status(400).json({ error: `metric must be one of: ${METRICS.join(", ")}` });
    return;
  }

  if (metric === "monthlySales") {
    res.status(200).json({ metric, data: await getMonthlySalesSeries() });
    return;
  }
  if (metric === "dailySales") {
    res.status(200).json({ metric, data: await getDailySales() });
    return;
  }
  if (metric === "topCustomers") {
    res.status(200).json({ metric, data: await getTopCustomers() });
    return;
  }

  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }

  if (metric === "category") {
    res.status(200).json({ metric, range, data: await getSalesByCategory(range.from, range.to) });
    return;
  }
  if (metric === "region") {
    res.status(200).json({ metric, range, data: await getSalesByRegion(range.from, range.to) });
    return;
  }
  if (metric === "revenueTrend") {
    res.status(200).json({ metric, range, data: await getRevenueTrendSeries(range.from, range.to) });
    return;
  }
  // profitTrend
  res.status(200).json({ metric, range, data: await getProfitTrend(range.from, range.to) });
}
