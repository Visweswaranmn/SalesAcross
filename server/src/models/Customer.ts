import { Schema, model, Document, Types } from "mongoose";
import { CustomerSegment, CUSTOMER_SEGMENTS, Region, REGIONS } from "../types";

export interface CustomerDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone: string;
  segment: CustomerSegment;
  region: Region;
  ownerId: Types.ObjectId;
  createdAt: Date;
}

const customerSchema = new Schema<CustomerDocument>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  segment: { type: String, enum: CUSTOMER_SEGMENTS, required: true, default: "New" },
  region: { type: String, enum: REGIONS, required: true, index: true },
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

export const Customer = model<CustomerDocument>("Customer", customerSchema);
