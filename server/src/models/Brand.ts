import { Schema, model, Document, Types } from "mongoose";

export interface BrandDocument extends Document {
  _id: Types.ObjectId;
  name: string;
}

const brandSchema = new Schema<BrandDocument>({
  name: { type: String, required: true, trim: true, unique: true },
});

export const Brand = model<BrandDocument>("Brand", brandSchema);
