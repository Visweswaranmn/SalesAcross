import { Request, Response } from "express";
import { Types } from "mongoose";
import { Order } from "../models/Order";
import { SiteVisit } from "../models/SiteVisit";
import { SalesTarget } from "../models/SalesTarget";
import { User } from "../models/User";
import { parseDateRange, previousPeriod } from "../utils/dateRange";
import { monthKeysInRange } from "../utils/dateBuckets";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

async function sumRevenueProfitOrders(match: Record<string, unknown>) {
  const [result] = await Order.aggregate([
    { $match: match },
    { $group: { _id: null, revenue: { $sum: "$totalAmount" }, profit: { $sum: "$profit" }, orderCount: { $sum: 1 } } },
  ]);
  return {
    revenue: result?.revenue ?? 0,
    profit: result?.profit ?? 0,
    orderCount: result?.orderCount ?? 0,
  };
}

export async function getKpis(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }

  const isExec = req.user.role === "sales_executive";
  const userScope = isExec ? new Types.ObjectId(req.user.sub) : undefined;
  const baseMatch: Record<string, unknown> = {
    orderDate: { $gte: range.from, $lte: range.to },
    status: "delivered",
    ...(userScope ? { userId: userScope } : {}),
  };

  const prevRange = previousPeriod(range);
  const prevMatch: Record<string, unknown> = {
    orderDate: { $gte: prevRange.from, $lte: prevRange.to },
    status: "delivered",
    ...(userScope ? { userId: userScope } : {}),
  };

  const [current, visitDocs, currentCustomerIds, prevCustomerIds, firstOrderDates, targets] = await Promise.all([
    sumRevenueProfitOrders(baseMatch),
    SiteVisit.aggregate([
      { $match: { date: { $gte: range.from.toISOString().slice(0, 10), $lte: range.to.toISOString().slice(0, 10) } } },
      { $group: { _id: null, visits: { $sum: "$visits" } } },
    ]),
    Order.distinct("customerId", baseMatch),
    Order.distinct("customerId", prevMatch),
    Order.aggregate([
      { $match: { status: "delivered", ...(userScope ? { userId: userScope } : {}) } },
      { $group: { _id: "$customerId", firstOrderDate: { $min: "$orderDate" } } },
    ]),
    SalesTarget.find({
      period: { $in: monthKeysInRange(range.from, range.to) },
      ...(userScope ? { userId: userScope } : {}),
    }).populate("userId", "name"),
  ]);

  const profitMargin = current.revenue > 0 ? round2(current.profit / current.revenue) : 0;
  const averageOrderValue = current.orderCount > 0 ? round2(current.revenue / current.orderCount) : 0;

  const totalVisits = visitDocs[0]?.visits ?? 0;
  const conversionRate = totalVisits > 0 ? round2(current.orderCount / totalVisits) : null;

  const prevSet = new Set(prevCustomerIds.map((id) => String(id)));
  const retainedCount = currentCustomerIds.filter((id) => prevSet.has(String(id))).length;
  const customerRetention = prevCustomerIds.length > 0 ? round2(retainedCount / prevCustomerIds.length) : null;

  const customerAcquisition = firstOrderDates.filter(
    (d) => d.firstOrderDate >= range.from && d.firstOrderDate <= range.to
  ).length;

  const targetsByUser = new Map<string, number>();
  for (const t of targets) {
    const key = String(t.userId._id ?? t.userId);
    targetsByUser.set(key, (targetsByUser.get(key) ?? 0) + t.targetAmount);
  }

  const relevantUserIds = userScope ? [userScope] : [...targetsByUser.keys()].map((id) => new Types.ObjectId(id));
  const actualByRep = await Order.aggregate([
    { $match: { orderDate: { $gte: range.from, $lte: range.to }, status: "delivered", userId: { $in: relevantUserIds } } },
    { $group: { _id: "$userId", revenue: { $sum: "$totalAmount" } } },
  ]);
  const actualByUserId = new Map(actualByRep.map((r) => [String(r._id), r.revenue as number]));

  const repIds = new Set([...targetsByUser.keys(), ...actualByUserId.keys()]);
  const repUsers = repIds.size > 0 ? await User.find({ _id: { $in: [...repIds] } }).select("name") : [];
  const repNameById = new Map(repUsers.map((u) => [String(u._id), u.name]));

  const perRep = [...repIds].map((id) => {
    const target = targetsByUser.get(id) ?? 0;
    const actual = actualByUserId.get(id) ?? 0;
    return {
      userId: id,
      name: repNameById.get(id) ?? "Unknown",
      target: round2(target),
      actual: round2(actual),
      achievementPct: target > 0 ? round2((actual / target) * 100) : null,
    };
  });

  const teamTarget = [...targetsByUser.values()].reduce((sum, v) => sum + v, 0);
  const teamActual = [...actualByUserId.values()].reduce((sum, v) => sum + v, 0);

  res.status(200).json({
    range: { from: range.from, to: range.to },
    profitMargin,
    conversionRate,
    visits: totalVisits,
    averageOrderValue,
    customerRetention,
    customerAcquisition,
    targetAchievement: {
      perRep,
      team: {
        target: round2(teamTarget),
        actual: round2(teamActual),
        achievementPct: teamTarget > 0 ? round2((teamActual / teamTarget) * 100) : null,
      },
    },
  });
}
