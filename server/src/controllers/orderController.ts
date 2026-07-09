import { Request, Response } from "express";
import { Types, FilterQuery } from "mongoose";
import { Order, OrderDocument, OrderItem } from "../models/Order";
import { Customer } from "../models/Customer";
import { Product } from "../models/Product";
import { User } from "../models/User";
import { parsePagination, paginatedResponse } from "../utils/pagination";
import { calculateOrderTotals } from "../utils/orderCalculations";
import { isValidStatusTransition } from "../services/orderStatusTransitions";
import { ORDER_STATUSES, OrderStatus } from "../types";

const ORDER_SORT_FIELDS = ["orderDate", "totalAmount", "status", "profit"];

function canManageOrders(role: string): boolean {
  return role === "admin" || role === "sales_manager";
}

function canAccessOrder(req: Request, order: OrderDocument): boolean {
  if (!req.user) return false;
  if (canManageOrders(req.user.role)) return true;
  return String(order.userId) === req.user.sub;
}

interface RawItemInput {
  productId?: unknown;
  quantity?: unknown;
  unitPrice?: unknown;
  discount?: unknown;
}

async function validateAndBuildItems(
  rawItems: unknown
): Promise<{ error: string } | { items: OrderItem[]; totalAmount: number; profit: number }> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: "items must be a non-empty array" };
  }

  const items: OrderItem[] = [];
  const costPrices: number[] = [];

  for (const raw of rawItems as RawItemInput[]) {
    const { productId, quantity, unitPrice, discount } = raw;

    if (typeof productId !== "string" || !Types.ObjectId.isValid(productId)) {
      return { error: "each item.productId must be a valid id" };
    }
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) {
      return { error: "each item.quantity must be a positive integer" };
    }
    if (typeof unitPrice !== "number" || Number.isNaN(unitPrice) || unitPrice < 0) {
      return { error: "each item.unitPrice must be a non-negative number" };
    }
    const resolvedDiscount = discount === undefined ? 0 : discount;
    if (typeof resolvedDiscount !== "number" || resolvedDiscount < 0 || resolvedDiscount > 100) {
      return { error: "each item.discount must be a number between 0 and 100" };
    }

    const product = await Product.findById(productId);
    if (!product) {
      return { error: `item.productId ${productId} does not reference an existing product` };
    }

    items.push({
      productId: new Types.ObjectId(productId),
      quantity,
      unitPrice,
      discount: resolvedDiscount,
    });
    costPrices.push(product.costPrice);
  }

  const { totalAmount, profit } = calculateOrderTotals(
    items.map((item, i) => ({
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      discount: item.discount,
      costPrice: costPrices[i],
    }))
  );

  return { items, totalAmount, profit };
}

export async function listOrders(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const pagination = parsePagination(req.query, ORDER_SORT_FIELDS, "orderDate");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }

  const filter: FilterQuery<OrderDocument> = {};

  if (req.user.role === "sales_executive") {
    filter.userId = new Types.ObjectId(req.user.sub);
  } else if (typeof req.query.userId === "string") {
    if (!Types.ObjectId.isValid(req.query.userId)) {
      res.status(400).json({ error: "userId must be a valid id" });
      return;
    }
    filter.userId = new Types.ObjectId(req.query.userId);
  }

  if (typeof req.query.customerId === "string") {
    if (!Types.ObjectId.isValid(req.query.customerId)) {
      res.status(400).json({ error: "customerId must be a valid id" });
      return;
    }
    filter.customerId = new Types.ObjectId(req.query.customerId);
  }

  if (typeof req.query.status === "string") {
    if (!ORDER_STATUSES.includes(req.query.status as OrderStatus)) {
      res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(", ")}` });
      return;
    }
    filter.status = req.query.status as OrderStatus;
  }

  const { skip, limit, sortBy, order } = pagination.value;
  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort({ [sortBy]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name email")
      .populate("userId", "name"),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}

export async function getOrder(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }
  const order = await Order.findById(req.params.id)
    .populate("customerId", "name email")
    .populate("userId", "name")
    .populate("items.productId", "name sku");
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (!canAccessOrder(req, order)) {
    res.status(403).json({ error: "You do not have permission to view this order" });
    return;
  }
  res.status(200).json({ order });
}

export async function createOrder(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { customerId, items: rawItems, userId } = req.body ?? {};

  if (typeof customerId !== "string" || !Types.ObjectId.isValid(customerId)) {
    res.status(400).json({ error: "customerId must be a valid id" });
    return;
  }
  const customer = await Customer.findById(customerId);
  if (!customer) {
    res.status(400).json({ error: "customerId does not reference an existing customer" });
    return;
  }

  let resolvedUserId = req.user.sub;
  if (canManageOrders(req.user.role) && typeof userId === "string") {
    if (!Types.ObjectId.isValid(userId)) {
      res.status(400).json({ error: "userId must be a valid id" });
      return;
    }
    const rep = await User.findById(userId);
    if (!rep) {
      res.status(400).json({ error: "userId does not reference an existing user" });
      return;
    }
    resolvedUserId = userId;
  }

  const built = await validateAndBuildItems(rawItems);
  if ("error" in built) {
    res.status(400).json(built);
    return;
  }

  const orderDate = new Date();
  const order = await Order.create({
    customerId,
    userId: resolvedUserId,
    status: "pending",
    orderDate,
    totalAmount: built.totalAmount,
    profit: built.profit,
    items: built.items,
    statusHistory: [{ status: "pending", changedAt: orderDate }],
  });

  res.status(201).json({ order });
}

export async function updateOrderItems(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (!canAccessOrder(req, order)) {
    res.status(403).json({ error: "You do not have permission to update this order" });
    return;
  }
  if (order.status !== "pending") {
    res.status(409).json({ error: "Only orders in 'pending' status can have their items edited" });
    return;
  }

  const built = await validateAndBuildItems(req.body?.items);
  if ("error" in built) {
    res.status(400).json(built);
    return;
  }

  order.items = built.items;
  order.totalAmount = built.totalAmount;
  order.profit = built.profit;
  await order.save();

  res.status(200).json({ order });
}

export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (!canAccessOrder(req, order)) {
    res.status(403).json({ error: "You do not have permission to update this order" });
    return;
  }

  const { status } = req.body ?? {};
  if (typeof status !== "string" || !ORDER_STATUSES.includes(status as OrderStatus)) {
    res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(", ")}` });
    return;
  }

  if (!isValidStatusTransition(order.status, status as OrderStatus)) {
    res.status(409).json({ error: `Cannot transition order from '${order.status}' to '${status}'` });
    return;
  }

  const changedAt = new Date();
  order.status = status as OrderStatus;
  order.statusHistory.push({ status: order.status, changedAt });
  await order.save();

  res.status(200).json({ order });
}
