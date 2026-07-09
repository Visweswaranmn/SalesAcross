import { Request, Response } from "express";
import { Types } from "mongoose";
import { SalesTarget, PERIOD_RE } from "../models/SalesTarget";
import { User } from "../models/User";

function canManageTargets(role: string): boolean {
  return role === "admin" || role === "sales_manager";
}

export async function listSalesTargets(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const filter: Record<string, unknown> = {};

  if (typeof req.query.period === "string") {
    if (!PERIOD_RE.test(req.query.period)) {
      res.status(400).json({ error: "period must be in YYYY-MM format" });
      return;
    }
    filter.period = req.query.period;
  }

  if (req.user.role === "sales_executive") {
    filter.userId = new Types.ObjectId(req.user.sub);
  } else if (typeof req.query.userId === "string") {
    if (!Types.ObjectId.isValid(req.query.userId)) {
      res.status(400).json({ error: "userId must be a valid id" });
      return;
    }
    filter.userId = new Types.ObjectId(req.query.userId);
  }

  const targets = await SalesTarget.find(filter).populate("userId", "name").sort({ period: -1 });
  res.status(200).json({ items: targets });
}

export async function upsertSalesTarget(req: Request, res: Response): Promise<void> {
  if (!req.user || !canManageTargets(req.user.role)) {
    res.status(403).json({ error: "Only admin or sales_manager can manage sales targets" });
    return;
  }

  const { userId, period, targetAmount } = req.body ?? {};

  if (typeof userId !== "string" || !Types.ObjectId.isValid(userId)) {
    res.status(400).json({ error: "userId must be a valid id" });
    return;
  }
  if (!(await User.findById(userId))) {
    res.status(400).json({ error: "userId does not reference an existing user" });
    return;
  }
  if (typeof period !== "string" || !PERIOD_RE.test(period)) {
    res.status(400).json({ error: "period must be in YYYY-MM format" });
    return;
  }
  if (typeof targetAmount !== "number" || Number.isNaN(targetAmount) || targetAmount < 0) {
    res.status(400).json({ error: "targetAmount must be a non-negative number" });
    return;
  }

  const target = await SalesTarget.findOneAndUpdate(
    { userId, period },
    { userId, period, targetAmount },
    { upsert: true, new: true }
  );

  res.status(200).json({ target });
}

export async function deleteSalesTarget(req: Request, res: Response): Promise<void> {
  if (!req.user || !canManageTargets(req.user.role)) {
    res.status(403).json({ error: "Only admin or sales_manager can manage sales targets" });
    return;
  }
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid target id" });
    return;
  }

  const target = await SalesTarget.findById(req.params.id);
  if (!target) {
    res.status(404).json({ error: "Sales target not found" });
    return;
  }

  await target.deleteOne();
  res.status(200).json({ message: "Sales target deleted" });
}
