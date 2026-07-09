import { Request, Response } from "express";
import { Types, PipelineStage } from "mongoose";
import { Order } from "../models/Order";
import { Customer } from "../models/Customer";
import { parseDateRange } from "../utils/dateRange";
import { parsePagination, paginatedResponse } from "../utils/pagination";
import { streamCsv, streamExcel, streamPdf, fromArray, ExportCell } from "../services/reportExport";
import { ORDER_STATUSES, OrderStatus, REGIONS, Region, CUSTOMER_SEGMENTS, CustomerSegment } from "../types";
import { getProductPerformance } from "./productController";

type ExportFormat = "csv" | "excel" | "pdf";
type ParsedFormat = { ok: true; format: ExportFormat | null } | { ok: false; error: string };

function parseFormat(req: Request): ParsedFormat {
  const format = req.query.format;
  if (format === undefined) return { ok: true, format: null };
  if (format === "csv" || format === "excel" || format === "pdf") return { ok: true, format };
  return { ok: false, error: "format must be one of: csv, excel, pdf" };
}

function dateRangeLabel(from: Date, to: Date): string {
  return `${from.toLocaleDateString()} - ${to.toLocaleDateString()}`;
}

async function runExport(
  res: Response,
  format: ExportFormat,
  filenameBase: string,
  title: string,
  meta: { dateRangeLabel: string; generatedBy: string },
  headers: string[],
  rows: AsyncIterable<ExportCell[]>
): Promise<void> {
  if (format === "csv") {
    await streamCsv(res, filenameBase, headers, rows);
  } else if (format === "excel") {
    await streamExcel(res, filenameBase, title, headers, rows);
  } else {
    await streamPdf(res, filenameBase, title, meta, headers, rows);
  }
}

const SALES_SORT_FIELDS = ["orderDate", "totalAmount", "profit"];

export async function getSalesReport(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }
  const parsedFormat = parseFormat(req);
  if (!parsedFormat.ok) {
    res.status(400).json({ error: parsedFormat.error });
    return;
  }
  const format = parsedFormat.format;

  const match: Record<string, unknown> = { orderDate: { $gte: range.from, $lte: range.to } };

  if (typeof req.query.status === "string") {
    if (!ORDER_STATUSES.includes(req.query.status as OrderStatus)) {
      res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(", ")}` });
      return;
    }
    match.status = req.query.status;
  }

  if (req.user.role === "sales_executive") {
    match.userId = new Types.ObjectId(req.user.sub);
  } else if (typeof req.query.userId === "string") {
    if (!Types.ObjectId.isValid(req.query.userId)) {
      res.status(400).json({ error: "userId must be a valid id" });
      return;
    }
    match.userId = new Types.ObjectId(req.query.userId);
  }

  let regionFilter: Region | undefined;
  if (typeof req.query.region === "string") {
    if (!REGIONS.includes(req.query.region as Region)) {
      res.status(400).json({ error: `region must be one of: ${REGIONS.join(", ")}` });
      return;
    }
    regionFilter = req.query.region as Region;
  }

  const basePipeline: PipelineStage[] = [
    { $match: match },
    { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } },
    { $unwind: "$customer" },
    { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "rep" } },
    { $unwind: "$rep" },
    ...(regionFilter ? [{ $match: { "customer.region": regionFilter } } as PipelineStage] : []),
    {
      $project: {
        _id: 0,
        orderDate: 1,
        customerName: "$customer.name",
        repName: "$rep.name",
        region: "$customer.region",
        status: 1,
        totalAmount: 1,
        profit: 1,
      },
    },
  ];

  const headers = ["Order Date", "Customer", "Sales Rep", "Region", "Status", "Total Amount", "Profit"];

  if (format) {
    const cursor = Order.aggregate([...basePipeline, { $sort: { orderDate: -1 } }]).cursor();
    async function* rows(): AsyncIterable<ExportCell[]> {
      for await (const doc of cursor) {
        yield [
          new Date(doc.orderDate).toLocaleDateString(),
          doc.customerName,
          doc.repName,
          doc.region,
          doc.status,
          doc.totalAmount,
          doc.profit,
        ];
      }
    }
    await runExport(
      res,
      format,
      "sales-report",
      "Sales Report",
      { dateRangeLabel: dateRangeLabel(range.from, range.to), generatedBy: req.user.name },
      headers,
      rows()
    );
    return;
  }

  const pagination = parsePagination(req.query, SALES_SORT_FIELDS, "orderDate");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }
  const { skip, limit, sortBy, order } = pagination.value;

  const [result] = await Order.aggregate([
    ...basePipeline,
    {
      $facet: {
        data: [{ $sort: { [sortBy]: order === "asc" ? 1 : -1 } }, { $skip: skip }, { $limit: limit }],
        metadata: [{ $count: "total" }],
      },
    },
  ]);
  res.status(200).json(paginatedResponse(result?.data ?? [], result?.metadata?.[0]?.total ?? 0, pagination.value));
}

const REVENUE_SORT_FIELDS = ["date", "revenue", "profit"];

export async function getRevenueReport(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }
  const parsedFormat = parseFormat(req);
  if (!parsedFormat.ok) {
    res.status(400).json({ error: parsedFormat.error });
    return;
  }
  const format = parsedFormat.format;

  const match: Record<string, unknown> = { orderDate: { $gte: range.from, $lte: range.to }, status: "delivered" };

  if (req.user.role === "sales_executive") {
    match.userId = new Types.ObjectId(req.user.sub);
  } else if (typeof req.query.userId === "string") {
    if (!Types.ObjectId.isValid(req.query.userId)) {
      res.status(400).json({ error: "userId must be a valid id" });
      return;
    }
    match.userId = new Types.ObjectId(req.query.userId);
  }

  let regionFilter: Region | undefined;
  if (typeof req.query.region === "string") {
    if (!REGIONS.includes(req.query.region as Region)) {
      res.status(400).json({ error: `region must be one of: ${REGIONS.join(", ")}` });
      return;
    }
    regionFilter = req.query.region as Region;
  }

  const pipeline: PipelineStage[] = [
    { $match: match },
    { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } },
    { $unwind: "$customer" },
    ...(regionFilter ? [{ $match: { "customer.region": regionFilter } } as PipelineStage] : []),
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$orderDate" } },
        revenue: { $sum: "$totalAmount" },
        profit: { $sum: "$profit" },
        orderCount: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        date: "$_id",
        revenue: { $round: ["$revenue", 2] },
        profit: { $round: ["$profit", 2] },
        orderCount: 1,
      },
    },
  ];

  const headers = ["Date", "Revenue", "Profit", "Order Count"];
  const rowsData: { date: string; revenue: number; profit: number; orderCount: number }[] = await Order.aggregate(
    pipeline
  );

  if (format) {
    const sorted = [...rowsData].sort((a, b) => a.date.localeCompare(b.date));
    await runExport(
      res,
      format,
      "revenue-report",
      "Revenue Report",
      { dateRangeLabel: dateRangeLabel(range.from, range.to), generatedBy: req.user.name },
      headers,
      fromArray(sorted.map((r) => [r.date, r.revenue, r.profit, r.orderCount]))
    );
    return;
  }

  const pagination = parsePagination(req.query, REVENUE_SORT_FIELDS, "date");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }
  const { skip, limit, sortBy, order } = pagination.value;
  const sorted = [...rowsData].sort((a, b) => {
    const dir = order === "asc" ? 1 : -1;
    const av = a[sortBy as keyof typeof a];
    const bv = b[sortBy as keyof typeof b];
    return av < bv ? -dir : av > bv ? dir : 0;
  });
  const page = sorted.slice(skip, skip + limit);

  res.status(200).json(paginatedResponse(page, rowsData.length, pagination.value));
}

const CUSTOMER_REPORT_SORT_FIELDS = ["name", "region", "segment", "ordersInPeriod", "revenueInPeriod"];

export async function getCustomerReport(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }
  const parsedFormat = parseFormat(req);
  if (!parsedFormat.ok) {
    res.status(400).json({ error: parsedFormat.error });
    return;
  }
  const format = parsedFormat.format;

  const customerMatch: Record<string, unknown> = {};

  if (req.user.role === "sales_executive") {
    customerMatch.ownerId = new Types.ObjectId(req.user.sub);
  } else if (typeof req.query.ownerId === "string") {
    if (!Types.ObjectId.isValid(req.query.ownerId)) {
      res.status(400).json({ error: "ownerId must be a valid id" });
      return;
    }
    customerMatch.ownerId = new Types.ObjectId(req.query.ownerId);
  }

  if (typeof req.query.region === "string") {
    if (!REGIONS.includes(req.query.region as Region)) {
      res.status(400).json({ error: `region must be one of: ${REGIONS.join(", ")}` });
      return;
    }
    customerMatch.region = req.query.region;
  }
  if (typeof req.query.segment === "string") {
    if (!CUSTOMER_SEGMENTS.includes(req.query.segment as CustomerSegment)) {
      res.status(400).json({ error: `segment must be one of: ${CUSTOMER_SEGMENTS.join(", ")}` });
      return;
    }
    customerMatch.segment = req.query.segment;
  }

  const pipeline: PipelineStage[] = [
    { $match: customerMatch },
    {
      $lookup: {
        from: "orders",
        let: { customerId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$customerId", "$$customerId"] },
              orderDate: { $gte: range.from, $lte: range.to },
              status: "delivered",
            },
          },
        ],
        as: "ordersInRange",
      },
    },
    {
      $project: {
        _id: 0,
        name: 1,
        email: 1,
        region: 1,
        segment: 1,
        ordersInPeriod: { $size: "$ordersInRange" },
        revenueInPeriod: { $round: [{ $sum: "$ordersInRange.totalAmount" }, 2] },
      },
    },
  ];

  const headers = ["Name", "Email", "Region", "Segment", "Orders In Period", "Revenue In Period"];
  const rowsData: {
    name: string;
    email: string;
    region: string;
    segment: string;
    ordersInPeriod: number;
    revenueInPeriod: number;
  }[] = await Customer.aggregate(pipeline);

  if (format) {
    await runExport(
      res,
      format,
      "customer-report",
      "Customer Report",
      { dateRangeLabel: dateRangeLabel(range.from, range.to), generatedBy: req.user.name },
      headers,
      fromArray(
        rowsData.map((r) => [r.name, r.email, r.region, r.segment, r.ordersInPeriod, r.revenueInPeriod])
      )
    );
    return;
  }

  const pagination = parsePagination(req.query, CUSTOMER_REPORT_SORT_FIELDS, "name");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }
  const { skip, limit, sortBy, order } = pagination.value;
  const sorted = [...rowsData].sort((a, b) => {
    const dir = order === "asc" ? 1 : -1;
    const av = a[sortBy as keyof typeof a];
    const bv = b[sortBy as keyof typeof b];
    return av < bv ? -dir : av > bv ? dir : 0;
  });
  const page = sorted.slice(skip, skip + limit);

  res.status(200).json(paginatedResponse(page, rowsData.length, pagination.value));
}

export async function getProductReport(req: Request, res: Response): Promise<void> {
  const parsedFormat = parseFormat(req);
  if (!parsedFormat.ok) {
    res.status(400).json({ error: parsedFormat.error });
    return;
  }
  const format = parsedFormat.format;
  if (!format) {
    await getProductPerformance(req, res);
    return;
  }

  if (!req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }

  let categoryFilter: Types.ObjectId | undefined;
  if (typeof req.query.categoryId === "string") {
    if (!Types.ObjectId.isValid(req.query.categoryId)) {
      res.status(400).json({ error: "categoryId must be a valid id" });
      return;
    }
    categoryFilter = new Types.ObjectId(req.query.categoryId);
  }
  let brandFilter: Types.ObjectId | undefined;
  if (typeof req.query.brandId === "string") {
    if (!Types.ObjectId.isValid(req.query.brandId)) {
      res.status(400).json({ error: "brandId must be a valid id" });
      return;
    }
    brandFilter = new Types.ObjectId(req.query.brandId);
  }

  const pipeline: PipelineStage[] = [
    { $match: { orderDate: { $gte: range.from, $lte: range.to }, status: "delivered" } },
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
    { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
    { $unwind: "$product" },
    ...(categoryFilter ? [{ $match: { "product.categoryId": categoryFilter } } as PipelineStage] : []),
    ...(brandFilter ? [{ $match: { "product.brandId": brandFilter } } as PipelineStage] : []),
    {
      $addFields: {
        profit: { $subtract: ["$revenue", { $multiply: ["$product.costPrice", "$unitsSold"] }] },
      },
    },
    {
      $addFields: {
        profitMargin: { $cond: [{ $gt: ["$revenue", 0] }, { $divide: ["$profit", "$revenue"] }, 0] },
      },
    },
    {
      $project: {
        _id: 0,
        name: "$product.name",
        sku: "$product.sku",
        revenue: { $round: ["$revenue", 2] },
        unitsSold: 1,
        profit: { $round: ["$profit", 2] },
        profitMargin: { $round: ["$profitMargin", 4] },
      },
    },
    { $sort: { revenue: -1 } },
  ];

  const headers = ["Product", "SKU", "Revenue", "Units Sold", "Profit", "Profit Margin"];
  const rowsData: { name: string; sku: string; revenue: number; unitsSold: number; profit: number; profitMargin: number }[] =
    await Order.aggregate(pipeline);

  await runExport(
    res,
    format,
    "product-report",
    "Product Report",
    { dateRangeLabel: dateRangeLabel(range.from, range.to), generatedBy: req.user.name },
    headers,
    fromArray(
      rowsData.map((r) => [r.name, r.sku, r.revenue, r.unitsSold, r.profit, `${(r.profitMargin * 100).toFixed(1)}%`])
    )
  );
}
