import { Schema, model, Document, Types } from "mongoose";

export type ReturnStatus = "requested" | "approved" | "rejected" | "refunded";
export const RETURN_STATUSES: ReturnStatus[] = ["requested", "approved", "rejected", "refunded"];

export interface ReturnDocument extends Document {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  productId: Types.ObjectId;
  reason: string;
  status: ReturnStatus;
  refundAmount: number;
  createdAt: Date;
}

const returnSchema = new Schema<ReturnDocument>({
  orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  reason: { type: String, required: true, trim: true },
  status: { type: String, enum: RETURN_STATUSES, required: true, default: "requested", index: true },
  refundAmount: { type: Number, required: true, default: 0, min: 0 },
  createdAt: { type: Date, default: Date.now },
});

export const Return = model<ReturnDocument>("Return", returnSchema);
