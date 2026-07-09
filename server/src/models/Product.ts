import { Schema, model, Document, Types } from "mongoose";

export interface ProductDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  sku: string;
  categoryId: Types.ObjectId;
  brandId: Types.ObjectId;
  costPrice: number;
  sellPrice: number;
  stockQuantity: number;
  reorderThreshold: number;
  createdAt: Date;
  isLowStock: boolean;
}

const productSchema = new Schema<ProductDocument>(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    brandId: { type: Schema.Types.ObjectId, ref: "Brand", required: true },
    costPrice: { type: Number, required: true, min: 0 },
    sellPrice: { type: Number, required: true, min: 0 },
    stockQuantity: { type: Number, required: true, min: 0, default: 0 },
    reorderThreshold: { type: Number, required: true, min: 0, default: 10 },
    createdAt: { type: Date, default: Date.now },
  },
  { toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.virtual("isLowStock").get(function (this: ProductDocument) {
  return this.stockQuantity <= this.reorderThreshold;
});

export const Product = model<ProductDocument>("Product", productSchema);
