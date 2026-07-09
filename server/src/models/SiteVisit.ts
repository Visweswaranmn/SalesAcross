import { Schema, model, Document, Types } from "mongoose";

export interface SiteVisitDocument extends Document {
  _id: Types.ObjectId;
  date: string; // "YYYY-MM-DD"
  visits: number;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const siteVisitSchema = new Schema<SiteVisitDocument>({
  date: { type: String, required: true, match: DATE_RE, unique: true, index: true },
  visits: { type: Number, required: true, min: 0 },
});

export const SiteVisit = model<SiteVisitDocument>("SiteVisit", siteVisitSchema);
export { DATE_RE };
