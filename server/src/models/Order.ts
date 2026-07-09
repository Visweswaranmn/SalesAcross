import { Schema, model, Document, Types } from "mongoose";
import { OrderStatus, ORDER_STATUSES } from "../types";

export interface OrderItem {
  productId: Types.ObjectId;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  changedAt: Date;
}

export interface OrderDocument extends Document {
  _id: Types.ObjectId;
  customerId: Types.ObjectId;
  userId: Types.ObjectId;
  status: OrderStatus;
  orderDate: Date;
  totalAmount: number;
  profit: number;
  items: OrderItem[];
  statusHistory: StatusHistoryEntry[];
}

const orderItemSchema = new Schema<OrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0, max: 100, default: 0 },
  },
  { _id: false }
);

const statusHistorySchema = new Schema<StatusHistoryEntry>(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    changedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDocument>({
  customerId: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  status: { type: String, enum: ORDER_STATUSES, required: true, default: "pending", index: true },
  orderDate: { type: Date, required: true, default: Date.now, index: true },
  totalAmount: { type: Number, required: true, min: 0 },
  profit: { type: Number, required: true },
  items: { type: [orderItemSchema], required: true, validate: (v: OrderItem[]) => v.length > 0 },
  statusHistory: { type: [statusHistorySchema], required: true, default: [] },
});

orderSchema.index({ orderDate: -1, status: 1 });

export const Order = model<OrderDocument>("Order", orderSchema);
