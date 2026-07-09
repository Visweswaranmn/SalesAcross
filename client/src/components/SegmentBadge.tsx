import type { CustomerSegment } from "../types";
import { Badge } from "./ui/Badge";

const SEGMENT_TONE: Record<CustomerSegment, "primary" | "info" | "success" | "warning"> = {
  VIP: "primary",
  Returning: "info",
  New: "success",
  "At-risk": "warning",
};

export function SegmentBadge({ segment }: { segment: CustomerSegment }) {
  return <Badge tone={SEGMENT_TONE[segment]}>{segment}</Badge>;
}
