import { Request, Response } from "express";
import { Types } from "mongoose";
import { Brand } from "../models/Brand";
import { Product } from "../models/Product";

export async function listBrands(_req: Request, res: Response): Promise<void> {
  const brands = await Brand.find().sort({ name: 1 });
  res.status(200).json({ items: brands });
}

export async function createBrand(req: Request, res: Response): Promise<void> {
  const { name } = req.body ?? {};
  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "name is required and must be at least 2 characters" });
    return;
  }

  const existing = await Brand.findOne({ name: name.trim() });
  if (existing) {
    res.status(409).json({ error: "A brand with this name already exists" });
    return;
  }

  const brand = await Brand.create({ name: name.trim() });
  res.status(201).json({ brand });
}

export async function updateBrand(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid brand id" });
    return;
  }
  const { name } = req.body ?? {};
  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "name is required and must be at least 2 characters" });
    return;
  }

  const brand = await Brand.findById(req.params.id);
  if (!brand) {
    res.status(404).json({ error: "Brand not found" });
    return;
  }

  const existing = await Brand.findOne({ name: name.trim(), _id: { $ne: brand._id } });
  if (existing) {
    res.status(409).json({ error: "A brand with this name already exists" });
    return;
  }

  brand.name = name.trim();
  await brand.save();
  res.status(200).json({ brand });
}

export async function deleteBrand(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid brand id" });
    return;
  }

  const brand = await Brand.findById(req.params.id);
  if (!brand) {
    res.status(404).json({ error: "Brand not found" });
    return;
  }

  const productCount = await Product.countDocuments({ brandId: brand._id });
  if (productCount > 0) {
    res.status(409).json({ error: "Cannot delete a brand that has products assigned to it" });
    return;
  }

  await brand.deleteOne();
  res.status(200).json({ message: "Brand deleted" });
}
