import { Schema, model, Document, Types } from "mongoose";
import { Role, ROLES } from "../types";

export interface UserDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  tokenVersion: number;
  createdAt: Date;
}

const userSchema = new Schema<UserDocument>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ROLES, required: true, default: "sales_executive" },
  tokenVersion: { type: Number, required: true, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

export const User = model<UserDocument>("User", userSchema);
