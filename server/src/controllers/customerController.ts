import { Request, Response } from "express";
import { Types, FilterQuery } from "mongoose";
import { Customer, CustomerDocument } from "../models/Customer";
import { Order } from "../models/Order";
import { User } from "../models/User";
import { parsePagination, paginatedResponse } from "../utils/pagination";
import { getCustomerOrderStats, computeSegment } from "../services/customerSegmentation";
import { CUSTOMER_SEGMENTS, REGIONS } from "../types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CUSTOMER_SORT_FIELDS = ["name", "createdAt", "region", "segment"];

function canManageCustomers(role: string): boolean {
  return role === "admin" || role === "sales_manager";
}

async function attachLifetimeValueAndSegment(customer: CustomerDocument) {
  const stats = await getCustomerOrderStats(customer._id);
  const segment = computeSegment(stats);
  if (segment !== customer.segment) {
    customer.segment = segment;
    await customer.save();
  }
  return { customer, stats };
}

export async function listCustomers(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const pagination = parsePagination(req.query, CUSTOMER_SORT_FIELDS, "createdAt");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }

  const filter: FilterQuery<CustomerDocument> = {};

  if (req.user.role === "sales_executive") {
    filter.ownerId = new Types.ObjectId(req.user.sub);
  } else if (typeof req.query.ownerId === "string") {
    if (!Types.ObjectId.isValid(req.query.ownerId)) {
      res.status(400).json({ error: "ownerId must be a valid id" });
      return;
    }
    filter.ownerId = new Types.ObjectId(req.query.ownerId);
  }

  if (typeof req.query.region === "string") {
    if (!REGIONS.includes(req.query.region as (typeof REGIONS)[number])) {
      res.status(400).json({ error: `region must be one of: ${REGIONS.join(", ")}` });
      return;
    }
    filter.region = req.query.region as (typeof REGIONS)[number];
  }

  if (typeof req.query.segment === "string") {
    if (!CUSTOMER_SEGMENTS.includes(req.query.segment as (typeof CUSTOMER_SEGMENTS)[number])) {
      res.status(400).json({ error: `segment must be one of: ${CUSTOMER_SEGMENTS.join(", ")}` });
      return;
    }
    filter.segment = req.query.segment as (typeof CUSTOMER_SEGMENTS)[number];
  }

  if (typeof req.query.search === "string" && req.query.search.trim().length > 0) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const { skip, limit, sortBy, order } = pagination.value;
  const [items, total] = await Promise.all([
    Customer.find(filter)
      .sort({ [sortBy]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit),
    Customer.countDocuments(filter),
  ]);

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}

function canAccessCustomer(req: Request, customer: CustomerDocument): boolean {
  if (!req.user) return false;
  if (canManageCustomers(req.user.role)) return true;
  return String(customer.ownerId) === req.user.sub;
}

export async function getCustomer(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid customer id" });
    return;
  }

  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  if (!canAccessCustomer(req, customer)) {
    res.status(403).json({ error: "You do not have permission to view this customer" });
    return;
  }

  const { stats } = await attachLifetimeValueAndSegment(customer);

  res.status(200).json({
    customer,
    lifetimeValue: stats.lifetimeValue,
    deliveredOrderCount: stats.deliveredOrderCount,
  });
}

export async function createCustomer(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { name, email, phone, region, ownerId } = req.body ?? {};

  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "name is required and must be at least 2 characters" });
    return;
  }
  if (typeof email !== "string" || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "a valid email is required" });
    return;
  }
  if (typeof phone !== "string" || phone.trim().length < 5) {
    res.status(400).json({ error: "a valid phone is required" });
    return;
  }
  if (typeof region !== "string" || !REGIONS.includes(region as (typeof REGIONS)[number])) {
    res.status(400).json({ error: `region must be one of: ${REGIONS.join(", ")}` });
    return;
  }

  let resolvedOwnerId = req.user.sub;
  if (canManageCustomers(req.user.role) && typeof ownerId === "string") {
    if (!Types.ObjectId.isValid(ownerId)) {
      res.status(400).json({ error: "ownerId must be a valid id" });
      return;
    }
    const owner = await User.findById(ownerId);
    if (!owner) {
      res.status(400).json({ error: "ownerId does not reference an existing user" });
      return;
    }
    resolvedOwnerId = ownerId;
  }

  const existing = await Customer.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409).json({ error: "A customer with this email already exists" });
    return;
  }

  const customer = await Customer.create({
    name: name.trim(),
    email: email.toLowerCase(),
    phone: phone.trim(),
    region,
    ownerId: resolvedOwnerId,
  });

  res.status(201).json({ customer });
}

export async function updateCustomer(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid customer id" });
    return;
  }

  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const { name, email, phone, region, ownerId } = req.body ?? {};

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2) {
      res.status(400).json({ error: "name must be at least 2 characters" });
      return;
    }
    customer.name = name.trim();
  }
  if (email !== undefined) {
    if (typeof email !== "string" || !EMAIL_RE.test(email)) {
      res.status(400).json({ error: "email must be a valid email address" });
      return;
    }
    const existing = await Customer.findOne({ email: email.toLowerCase(), _id: { $ne: customer._id } });
    if (existing) {
      res.status(409).json({ error: "A customer with this email already exists" });
      return;
    }
    customer.email = email.toLowerCase();
  }
  if (phone !== undefined) {
    if (typeof phone !== "string" || phone.trim().length < 5) {
      res.status(400).json({ error: "phone must be a valid phone number" });
      return;
    }
    customer.phone = phone.trim();
  }
  if (region !== undefined) {
    if (typeof region !== "string" || !REGIONS.includes(region as (typeof REGIONS)[number])) {
      res.status(400).json({ error: `region must be one of: ${REGIONS.join(", ")}` });
      return;
    }
    customer.region = region as (typeof REGIONS)[number];
  }
  if (ownerId !== undefined) {
    if (typeof ownerId !== "string" || !Types.ObjectId.isValid(ownerId)) {
      res.status(400).json({ error: "ownerId must be a valid id" });
      return;
    }
    const owner = await User.findById(ownerId);
    if (!owner) {
      res.status(400).json({ error: "ownerId does not reference an existing user" });
      return;
    }
    customer.ownerId = new Types.ObjectId(ownerId);
  }

  await customer.save();
  res.status(200).json({ customer });
}

export async function deleteCustomer(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid customer id" });
    return;
  }

  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const orderCount = await Order.countDocuments({ customerId: customer._id });
  if (orderCount > 0) {
    res.status(409).json({ error: "Cannot delete a customer with existing orders" });
    return;
  }

  await customer.deleteOne();
  res.status(200).json({ message: "Customer deleted" });
}

const ORDER_SORT_FIELDS = ["orderDate", "totalAmount", "status"];

export async function getCustomerOrders(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid customer id" });
    return;
  }

  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }
  if (!canAccessCustomer(req, customer)) {
    res.status(403).json({ error: "You do not have permission to view this customer's orders" });
    return;
  }

  const pagination = parsePagination(req.query, ORDER_SORT_FIELDS, "orderDate");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }

  const { skip, limit, sortBy, order } = pagination.value;
  const filter = { customerId: customer._id };
  const [items, total] = await Promise.all([
    Order.find(filter)
      .sort({ [sortBy]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}
