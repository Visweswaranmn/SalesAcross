import { test } from "node:test";
import assert from "node:assert/strict";
import { generateDayKeys, generateMonthKeys, monthKeysInRange, trailingMovingAverage } from "./dateBuckets";

test("generateDayKeys produces one key per day inclusive of both ends", () => {
  const keys = generateDayKeys(new Date("2026-01-01T00:00:00.000Z"), new Date("2026-01-03T23:59:59.000Z"));
  assert.deepEqual(keys, ["2026-01-01", "2026-01-02", "2026-01-03"]);
});

test("generateMonthKeys produces trailing months ending at the current month", () => {
  const keys = generateMonthKeys(3, new Date("2026-07-15T00:00:00.000Z"));
  assert.deepEqual(keys, ["2026-05", "2026-06", "2026-07"]);
});

test("generateMonthKeys handles a year boundary", () => {
  const keys = generateMonthKeys(3, new Date("2026-01-15T00:00:00.000Z"));
  assert.deepEqual(keys, ["2025-11", "2025-12", "2026-01"]);
});

test("monthKeysInRange returns a single key for a range within one month", () => {
  const keys = monthKeysInRange(new Date("2026-07-01T00:00:00.000Z"), new Date("2026-07-20T00:00:00.000Z"));
  assert.deepEqual(keys, ["2026-07"]);
});

test("monthKeysInRange spans multiple months including a year boundary", () => {
  const keys = monthKeysInRange(new Date("2025-12-15T00:00:00.000Z"), new Date("2026-02-05T00:00:00.000Z"));
  assert.deepEqual(keys, ["2025-12", "2026-01", "2026-02"]);
});

test("trailingMovingAverage averages over the trailing window", () => {
  const result = trailingMovingAverage([10, 20, 30, 40], 2);
  // day0: avg(10)=10, day1: avg(10,20)=15, day2: avg(20,30)=25, day3: avg(30,40)=35
  assert.deepEqual(result, [10, 15, 25, 35]);
});

test("trailingMovingAverage shrinks the window at the start of the series", () => {
  const result = trailingMovingAverage([5], 7);
  assert.deepEqual(result, [5]);
});
