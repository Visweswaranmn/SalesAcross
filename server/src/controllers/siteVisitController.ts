import { Request, Response } from "express";
import { SiteVisit, DATE_RE } from "../models/SiteVisit";

function canManageVisits(role: string): boolean {
  return role === "admin" || role === "sales_manager";
}

export async function listSiteVisits(req: Request, res: Response): Promise<void> {
  const filter: Record<string, unknown> = {};

  if (typeof req.query.from === "string" || typeof req.query.to === "string") {
    const range: Record<string, string> = {};
    if (typeof req.query.from === "string") {
      if (!DATE_RE.test(req.query.from)) {
        res.status(400).json({ error: "from must be in YYYY-MM-DD format" });
        return;
      }
      range.$gte = req.query.from;
    }
    if (typeof req.query.to === "string") {
      if (!DATE_RE.test(req.query.to)) {
        res.status(400).json({ error: "to must be in YYYY-MM-DD format" });
        return;
      }
      range.$lte = req.query.to;
    }
    filter.date = range;
  }

  const visits = await SiteVisit.find(filter).sort({ date: 1 });
  res.status(200).json({ items: visits });
}

export async function upsertSiteVisit(req: Request, res: Response): Promise<void> {
  if (!req.user || !canManageVisits(req.user.role)) {
    res.status(403).json({ error: "Only admin or sales_manager can record site visits" });
    return;
  }

  const { date, visits } = req.body ?? {};

  if (typeof date !== "string" || !DATE_RE.test(date)) {
    res.status(400).json({ error: "date must be in YYYY-MM-DD format" });
    return;
  }
  if (typeof visits !== "number" || Number.isNaN(visits) || visits < 0) {
    res.status(400).json({ error: "visits must be a non-negative number" });
    return;
  }

  const siteVisit = await SiteVisit.findOneAndUpdate({ date }, { date, visits }, { upsert: true, new: true });

  res.status(200).json({ siteVisit });
}
