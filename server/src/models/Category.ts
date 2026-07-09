import { Schema, model, Document, Types } from "mongoose";

export interface CategoryDocument extends Document {
  _id: Types.ObjectId;
  name: string;
}

const categorySchema = new Schema<CategoryDocument>({
  name: { type: String, required: true, trim: true, unique: true },
});

export const Category = model<CategoryDocument>("Category", categorySchema);
