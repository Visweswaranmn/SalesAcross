import { Schema, model, Document, Types } from "mongoose";

export type NotificationType = "low_sales" | "target_achieved" | "high_performing_product" | "low_inventory";
export const NOTIFICATION_TYPES: NotificationType[] = [
  "low_sales",
  "target_achieved",
  "high_performing_product",
  "low_inventory",
];

export interface NotificationDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  message: string;
  isRead: boolean;
  // Uniquely identifies the triggering event (e.g. "low_inventory:<productId>:<userId>:<date>")
  // so the scheduled job can run repeatedly without spamming duplicate notifications.
  dedupeKey: string;
  createdAt: Date;
}

const notificationSchema = new Schema<NotificationDocument>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, required: true, default: false },
  dedupeKey: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

export const Notification = model<NotificationDocument>("Notification", notificationSchema);
