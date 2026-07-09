import { Request, Response } from "express";
import { Types } from "mongoose";
import { Notification } from "../models/Notification";
import { parsePagination, paginatedResponse } from "../utils/pagination";
import { runNotificationChecks } from "../jobs/notificationChecks";

const SORT_FIELDS = ["createdAt", "isRead"];

export async function listNotifications(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const pagination = parsePagination(req.query, SORT_FIELDS, "createdAt");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }

  const filter: Record<string, unknown> = { userId: new Types.ObjectId(req.user.sub) };
  if (req.query.isRead === "true") filter.isRead = true;
  else if (req.query.isRead === "false") filter.isRead = false;

  const { skip, limit, sortBy, order } = pagination.value;
  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ [sortBy]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
  ]);

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}

export async function getUnreadCount(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const count = await Notification.countDocuments({ userId: new Types.ObjectId(req.user.sub), isRead: false });
  res.status(200).json({ count });
}

export async function markAsRead(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid notification id" });
    return;
  }

  const notification = await Notification.findOne({ _id: req.params.id, userId: req.user.sub });
  if (!notification) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }

  notification.isRead = true;
  await notification.save();
  res.status(200).json({ notification });
}

export async function markAllAsRead(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const result = await Notification.updateMany({ userId: req.user.sub, isRead: false }, { isRead: true });
  res.status(200).json({ updated: result.modifiedCount });
}

export async function runChecksNow(req: Request, res: Response): Promise<void> {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ error: "Only admin can manually trigger notification checks" });
    return;
  }
  const result = await runNotificationChecks();
  res.status(200).json(result);
}
