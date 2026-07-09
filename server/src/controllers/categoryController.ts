import { Request, Response } from "express";
import { Types } from "mongoose";
import { Category } from "../models/Category";
import { Product } from "../models/Product";

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const categories = await Category.find().sort({ name: 1 });
  res.status(200).json({ items: categories });
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const { name } = req.body ?? {};
  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "name is required and must be at least 2 characters" });
    return;
  }

  const existing = await Category.findOne({ name: name.trim() });
  if (existing) {
    res.status(409).json({ error: "A category with this name already exists" });
    return;
  }

  const category = await Category.create({ name: name.trim() });
  res.status(201).json({ category });
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid category id" });
    return;
  }
  const { name } = req.body ?? {};
  if (typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "name is required and must be at least 2 characters" });
    return;
  }

  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  const existing = await Category.findOne({ name: name.trim(), _id: { $ne: category._id } });
  if (existing) {
    res.status(409).json({ error: "A category with this name already exists" });
    return;
  }

  category.name = name.trim();
  await category.save();
  res.status(200).json({ category });
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  if (!Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid category id" });
    return;
  }

  const category = await Category.findById(req.params.id);
  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  const productCount = await Product.countDocuments({ categoryId: category._id });
  if (productCount > 0) {
    res.status(409).json({ error: "Cannot delete a category that has products assigned to it" });
    return;
  }

  await category.deleteOne();
  res.status(200).json({ message: "Category deleted" });
}
