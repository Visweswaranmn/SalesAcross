import { Request, Response } from "express";
import { Types, FilterQuery, PipelineStage } from "mongoose";
import { Product, ProductDocument } from "../models/Product";
import { Category } from "../models/Category";
import { Brand } from "../models/Brand";
import { Order } from "../models/Order";
import { parsePagination, paginatedResponse } from "../utils/pagination";
import { parseDateRange } from "../utils/dateRange";

const PRODUCT_SORT_FIELDS = ["name", "sku", "sellPrice", "costPrice", "stockQuantity", "createdAt"];
const PERFORMANCE_SORT_FIELDS = ["revenue", "unitsSold", "profit", "profitMargin"];

async function validateProductBody(
  body: Record<string, unknown>,
  { partial }: { partial: boolean }
): Promise<{ error: string } | null> {
  const { name, sku, categoryId, brandId, costPrice, sellPrice, stockQuantity, reorderThreshold } = body;

  if (!partial || name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2) {
      return { error: "name is required and must be at least 2 characters" };
    }
  }
  if (!partial || sku !== undefined) {
    if (typeof sku !== "string" || sku.trim().length < 2) {
      return { error: "sku is required and must be at least 2 characters" };
    }
  }
  if (!partial || categoryId !== undefined) {
    if (typeof categoryId !== "string" || !Types.ObjectId.isValid(categoryId)) {
      return { error: "categoryId must be a valid id" };
    }
    if (!(await Category.findById(categoryId))) {
      return { error: "categoryId does not reference an existing category" };
    }
  }
  if (!partial || brandId !== undefined) {
    if (typeof brandId !== "string" || !Types.ObjectId.isValid(brandId)) {
      return { error: "brandId must be a valid id" };
    }
    if (!(await Brand.findById(brandId))) {
      return { error: "brandId does not reference an existing brand" };
    }
  }
  if (!partial || costPrice !== undefined) {
    if (typeof costPrice !== "number" || Number.isNaN(costPrice) || costPrice < 0) {
      return { error: "costPrice must be a non-negative number" };
    }
  }
  if (!partial || sellPrice !== undefined) {
    if (typeof sellPrice !== "number" || Number.isNaN(sellPrice) || sellPrice < 0) {
      return { error: "sellPrice must be a non-negative number" };
    }
  }
  if (stockQuantity !== undefined) {
    if (typeof stockQuantity !== "number" || Number.isNaN(stockQuantity) || stockQuantity < 0) {
      return { error: "stockQuantity must be a non-negative number" };
    }
  }
  if (reorderThreshold !== undefined) {
    if (typeof reorderThreshold !== "number" || Number.isNaN(reorderThreshold) || reorderThreshold < 0) {
      return { error: "reorderThreshold must be a non-negative number" };
    }
  }

  return null;
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  const pagination = parsePagination(req.query, PRODUCT_SORT_FIELDS, "name");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }

  const filter: FilterQuery<ProductDocument> = {};

  if (typeof req.query.categoryId === "string") {
    if (!Types.ObjectId.isValid(req.query.categoryId)) {
      res.status(400).json({ error: "categoryId must be a valid id" });
      return;
    }
    filter.categoryId = new Types.ObjectId(req.query.categoryId);
  }
  if (typeof req.query.brandId === "string") {
    if (!Types.ObjectId.isValid(req.query.brandId)) {
      res.status(400).json({ error: "brandId must be a valid id" });
      return;
    }
    filter.brandId = new Types.ObjectId(req.query.brandId);
  }
  if (req.query.lowStock === "true") {
    filter.$expr = { $lte: ["$stockQuantity", "$reorderThreshold"] };
  }
  if (typeof req.query.search === "string" && req.query.search.trim().length > 0) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { sku: regex }];
  }

  const { skip, limit, sortBy, order } = pagination.value;
  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ [sortBy]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limit)
      .populate("categoryId", "name")
      .populate("brandId", "name"),
    Product.countDocuments(filter),
  ]);

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}

export async function getProduct(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }
  const product = await Product.findById(req.params.id).populate("categoryId", "name").populate("brandId", "name");
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.status(200).json({ product });
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  const body = req.body ?? {};
  const validationError = await validateProductBody(body, { partial: false });
  if (validationError) {
    res.status(400).json(validationError);
    return;
  }

  const sku = (body.sku as string).trim().toUpperCase();
  const existing = await Product.findOne({ sku });
  if (existing) {
    res.status(409).json({ error: "A product with this SKU already exists" });
    return;
  }

  const product = await Product.create({
    name: (body.name as string).trim(),
    sku,
    categoryId: body.categoryId,
    brandId: body.brandId,
    costPrice: body.costPrice,
    sellPrice: body.sellPrice,
    stockQuantity: body.stockQuantity ?? 0,
    reorderThreshold: body.reorderThreshold ?? 10,
  });

  res.status(201).json({ product });
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const body = req.body ?? {};
  const validationError = await validateProductBody(body, { partial: true });
  if (validationError) {
    res.status(400).json(validationError);
    return;
  }

  if (body.sku !== undefined) {
    const sku = (body.sku as string).trim().toUpperCase();
    const existing = await Product.findOne({ sku, _id: { $ne: product._id } });
    if (existing) {
      res.status(409).json({ error: "A product with this SKU already exists" });
      return;
    }
    product.sku = sku;
  }
  if (body.name !== undefined) product.name = (body.name as string).trim();
  if (body.categoryId !== undefined) product.categoryId = body.categoryId as unknown as Types.ObjectId;
  if (body.brandId !== undefined) product.brandId = body.brandId as unknown as Types.ObjectId;
  if (body.costPrice !== undefined) product.costPrice = body.costPrice as number;
  if (body.sellPrice !== undefined) product.sellPrice = body.sellPrice as number;
  if (body.stockQuantity !== undefined) product.stockQuantity = body.stockQuantity as number;
  if (body.reorderThreshold !== undefined) product.reorderThreshold = body.reorderThreshold as number;

  await product.save();
  res.status(200).json({ product });
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid product id" });
    return;
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const orderCount = await Order.countDocuments({ "items.productId": product._id });
  if (orderCount > 0) {
    res.status(409).json({ error: "Cannot delete a product that appears in existing orders" });
    return;
  }

  await product.deleteOne();
  res.status(200).json({ message: "Product deleted" });
}

export async function getProductPerformance(req: Request, res: Response): Promise<void> {
  const range = parseDateRange(req.query.from, req.query.to);
  if (!range) {
    res.status(400).json({ error: "from and to are required as valid ISO date query params, with from <= to" });
    return;
  }

  const pagination = parsePagination(req.query, PERFORMANCE_SORT_FIELDS, "revenue");
  if (!pagination.ok) {
    res.status(400).json({ error: pagination.error });
    return;
  }
  const { skip, limit, sortBy, order } = pagination.value;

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
        productId: "$_id",
        name: "$product.name",
        sku: "$product.sku",
        revenue: { $round: ["$revenue", 2] },
        unitsSold: 1,
        profit: { $round: ["$profit", 2] },
        profitMargin: { $round: ["$profitMargin", 4] },
      },
    },
    {
      $facet: {
        data: [{ $sort: { [sortBy]: order === "asc" ? 1 : -1 } }, { $skip: skip }, { $limit: limit }],
        metadata: [{ $count: "total" }],
      },
    },
  ];

  const [result] = await Order.aggregate(pipeline);
  const items = result?.data ?? [];
  const total = result?.metadata?.[0]?.total ?? 0;

  res.status(200).json(paginatedResponse(items, total, pagination.value));
}
