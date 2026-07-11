import { Request, Response } from "express";
import { Model, Types } from "mongoose";

/**
 * Category and Brand are both simple named lookups referenced by Product,
 * with identical validation and delete-guard rules — this factory backs
 * both controllers instead of maintaining two copies of the same CRUD.
 */
interface TaxonomyOptions {
  label: string;
  responseKey: string;
  relatedField: string;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function buildTaxonomyController(model: Model<any>, relatedModel: Model<any>, options: TaxonomyOptions) {
  const { label, responseKey, relatedField } = options;

  async function list(_req: Request, res: Response): Promise<void> {
    const items = await model.find().sort({ name: 1 });
    res.status(200).json({ items });
  }

  async function create(req: Request, res: Response): Promise<void> {
    const { name } = req.body ?? {};
    if (typeof name !== "string" || name.trim().length < 2) {
      res.status(400).json({ error: "name is required and must be at least 2 characters" });
      return;
    }

    const existing = await model.findOne({ name: name.trim() });
    if (existing) {
      res.status(409).json({ error: `A ${label} with this name already exists` });
      return;
    }

    const doc = await model.create({ name: name.trim() });
    res.status(201).json({ [responseKey]: doc });
  }

  async function update(req: Request, res: Response): Promise<void> {
    if (!Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: `Invalid ${label} id` });
      return;
    }
    const { name } = req.body ?? {};
    if (typeof name !== "string" || name.trim().length < 2) {
      res.status(400).json({ error: "name is required and must be at least 2 characters" });
      return;
    }

    const doc = await model.findById(req.params.id);
    if (!doc) {
      res.status(404).json({ error: `${capitalize(label)} not found` });
      return;
    }

    const existing = await model.findOne({ name: name.trim(), _id: { $ne: doc._id } });
    if (existing) {
      res.status(409).json({ error: `A ${label} with this name already exists` });
      return;
    }

    doc.name = name.trim();
    await doc.save();
    res.status(200).json({ [responseKey]: doc });
  }

  async function remove(req: Request, res: Response): Promise<void> {
    if (!Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: `Invalid ${label} id` });
      return;
    }

    const doc = await model.findById(req.params.id);
    if (!doc) {
      res.status(404).json({ error: `${capitalize(label)} not found` });
      return;
    }

    const relatedCount = await relatedModel.countDocuments({ [relatedField]: doc._id });
    if (relatedCount > 0) {
      res.status(409).json({ error: `Cannot delete a ${label} that has products assigned to it` });
      return;
    }

    await doc.deleteOne();
    res.status(200).json({ message: `${capitalize(label)} deleted` });
  }

  return { list, create, update, remove };
}
