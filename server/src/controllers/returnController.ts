import { Request, Response } from "express";
import { Types, FilterQuery } from "mongoose";
import { Return, ReturnDocument, RETURN_STATUSES, ReturnStatus } from "../models/Return";
import { Order } from "../models/Order";
import { calculateLineRevenue } from "../utils/orderCalculations";
import { parsePagination, paginatedResponse } from "../utils/pagination";

const RETURN_SORT_FIELDS = ["createdAt", "status", "refundAmount"];

function canManageReturns(role: string): boolean {
  return role === "admin" || role === "sales_manager";
}

export async function listReturns(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const pagination = parsePagination(req.query, RETURN_SORT_FIELDS, "createdAt");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }

  const filter: FilterQuery<ReturnDocument> = {};

  if (req.user.role === "sales_executive") {
    const ownOrderIds = await Order.find({ userId: new Types.ObjectId(req.user.sub) }).distinct("_id");
    filter.orderId = { $in: ownOrderIds };
  }

  if (typeof req.query.status === "string") {
    if (!RETURN_STATUSES.includes(req.query.status as ReturnStatus)) {
      res.status(400).json({ error: `status must be one of: ${RETURN_STATUSES.join(", ")}` });
      return;
    }
    filter.status = req.query.status as ReturnStatus;
  }

  const { skip, limit, sortBy, order } = pagination.value;
  const [items, total] = await Promise.all([
    Return.find(filter)
      .sort({ [sortBy]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit)
      .populate("orderId", "orderDate totalAmount userId")
      .populate("productId", "name sku"),
    Return.countDocuments(filter),
  ]);

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}

export async function createReturn(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { orderId, productId, reason } = req.body ?? {};

  if (typeof orderId !== "string" || !Types.ObjectId.isValid(orderId)) {
    res.status(400).json({ error: "orderId must be a valid id" });
    return;
  }
  if (typeof productId !== "string" || !Types.ObjectId.isValid(productId)) {
    res.status(400).json({ error: "productId must be a valid id" });
    return;
  }
  if (typeof reason !== "string" || reason.trim().length < 3) {
    res.status(400).json({ error: "reason is required and must be at least 3 characters" });
    return;
  }

  const order = await Order.findById(orderId);
  if (!order) {
    res.status(400).json({ error: "orderId does not reference an existing order" });
    return;
  }
  if (!canManageReturns(req.user.role) && String(order.userId) !== req.user.sub) {
    res.status(403).json({ error: "You do not have permission to request a return on this order" });
    return;
  }
  if (order.status !== "delivered") {
    res.status(409).json({ error: "Returns can only be requested against delivered orders" });
    return;
  }
  const orderItem = order.items.find((item) => String(item.productId) === productId);
  if (!orderItem) {
    res.status(400).json({ error: "productId is not one of this order's line items" });
    return;
  }

  const existing = await Return.findOne({
    orderId: order._id,
    productId,
    status: { $in: ["requested", "approved"] },
  });
  if (existing) {
    res.status(409).json({ error: "A pending return already exists for this order item" });
    return;
  }

  const returnDoc = await Return.create({
    orderId: order._id,
    productId,
    reason: reason.trim(),
    status: "requested",
    refundAmount: 0,
  });

  res.status(201).json({ return: returnDoc });
}

export async function approveReturn(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid return id" });
    return;
  }
  const returnDoc = await Return.findById(req.params.id);
  if (!returnDoc) {
    res.status(404).json({ error: "Return not found" });
    return;
  }
  if (returnDoc.status !== "requested") {
    res.status(409).json({ error: `Cannot approve a return in '${returnDoc.status}' status` });
    return;
  }

  const order = await Order.findById(returnDoc.orderId);
  if (!order) {
    res.status(404).json({ error: "The order for this return no longer exists" });
    return;
  }
  const orderItem = order.items.find((item) => String(item.productId) === String(returnDoc.productId));
  const refundAmount = orderItem
    ? Math.round(calculateLineRevenue(orderItem) * 100) / 100
    : 0;

  returnDoc.status = "approved";
  returnDoc.refundAmount = refundAmount;
  await returnDoc.save();

  res.status(200).json({ return: returnDoc });
}

export async function rejectReturn(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid return id" });
    return;
  }
  const returnDoc = await Return.findById(req.params.id);
  if (!returnDoc) {
    res.status(404).json({ error: "Return not found" });
    return;
  }
  if (returnDoc.status !== "requested") {
    res.status(409).json({ error: `Cannot reject a return in '${returnDoc.status}' status` });
    return;
  }

  returnDoc.status = "rejected";
  await returnDoc.save();

  res.status(200).json({ return: returnDoc });
}

export async function refundReturn(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid return id" });
    return;
  }
  const returnDoc = await Return.findById(req.params.id);
  if (!returnDoc) {
    res.status(404).json({ error: "Return not found" });
    return;
  }
  if (returnDoc.status !== "approved") {
    res.status(409).json({ error: `Cannot finalize a refund for a return in '${returnDoc.status}' status` });
    return;
  }

  returnDoc.status = "refunded";
  await returnDoc.save();

  const order = await Order.findById(returnDoc.orderId);
  if (order) {
    order.status = "returned";
    order.statusHistory.push({ status: "returned", changedAt: new Date() });
    await order.save();
  }

  res.status(200).json({ return: returnDoc });
}
