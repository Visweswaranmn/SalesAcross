import { Schema, model, Document, Types } from "mongoose";

export interface SalesTargetDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  period: string; // "YYYY-MM"
  targetAmount: number;
}

const PERIOD_RE = /^\d{4}-\d{2}$/;

const salesTargetSchema = new Schema<SalesTargetDocument>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  period: { type: String, required: true, match: PERIOD_RE, index: true },
  targetAmount: { type: Number, required: true, min: 0 },
});

salesTargetSchema.index({ userId: 1, period: 1 }, { unique: true });

export const SalesTarget = model<SalesTargetDocument>("SalesTarget", salesTargetSchema);
export { PERIOD_RE };
