import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSegment } from "./customerSegmentation";

const NOW = new Date("2026-07-05T00:00:00.000Z");

test("computeSegment returns New for a customer with no delivered orders", () => {
  assert.equal(computeSegment({ lifetimeValue: 0, deliveredOrderCount: 0, lastDeliveredAt: null }, NOW), "New");
});

test("computeSegment returns VIP when lifetime value crosses the threshold", () => {
  const stats = { lifetimeValue: 10000, deliveredOrderCount: 3, lastDeliveredAt: NOW };
  assert.equal(computeSegment(stats, NOW), "VIP");
});

test("computeSegment returns At-risk when the last delivery is outside the window", () => {
  const staleDate = new Date(NOW.getTime() - 200 * 24 * 60 * 60 * 1000);
  const stats = { lifetimeValue: 500, deliveredOrderCount: 2, lastDeliveredAt: staleDate };
  assert.equal(computeSegment(stats, NOW), "At-risk");
});

test("computeSegment returns Returning for a recent, non-VIP delivered customer", () => {
  const recentDate = new Date(NOW.getTime() - 5 * 24 * 60 * 60 * 1000);
  const stats = { lifetimeValue: 500, deliveredOrderCount: 2, lastDeliveredAt: recentDate };
  assert.equal(computeSegment(stats, NOW), "Returning");
});
