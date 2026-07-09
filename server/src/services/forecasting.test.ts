import { test } from "node:test";
import assert from "node:assert/strict";
import { linearRegression, predictNext, projectSeries, seasonalIndex } from "./forecasting";

test("linearRegression fits a perfect line exactly", () => {
  // y = 2x + 10
  const { slope, intercept } = linearRegression([10, 12, 14, 16, 18]);
  assert.equal(slope, 2);
  assert.equal(intercept, 10);
});

test("linearRegression returns a flat line for constant values", () => {
  const { slope, intercept } = linearRegression([50, 50, 50, 50]);
  assert.equal(slope, 0);
  assert.equal(intercept, 50);
});

test("linearRegression handles a single point as a flat line at that value", () => {
  const { slope, intercept } = linearRegression([42]);
  assert.equal(slope, 0);
  assert.equal(intercept, 42);
});

test("predictNext extrapolates one step beyond a rising trend", () => {
  // y = 2x + 10 -> at x=5 (the 6th point), predicted y = 20
  assert.equal(predictNext([10, 12, 14, 16, 18]), 20);
});

test("predictNext clamps negative predictions to zero", () => {
  // steeply declining series would predict a negative next value
  assert.equal(predictNext([100, 50, 0], 1), 0);
});

test("predictNext returns 0 for an empty series", () => {
  assert.equal(predictNext([]), 0);
});

test("projectSeries extends a rising trend for multiple future steps", () => {
  const projected = projectSeries([10, 12, 14, 16, 18], 3);
  assert.deepEqual(projected, [20, 22, 24]);
});

test("projectSeries returns an empty array when stepsAhead is zero", () => {
  assert.deepEqual(projectSeries([10, 20, 30], 0), []);
});

test("seasonalIndex identifies a month that over-indexes relative to the overall average", () => {
  const totals = [
    { monthNumber: 1, total: 100 },
    { monthNumber: 2, total: 100 },
    { monthNumber: 12, total: 300 }, // December runs hot (e.g. holiday season)
  ];
  const result = seasonalIndex(totals);
  const december = result.find((r) => r.monthNumber === 12);
  const january = result.find((r) => r.monthNumber === 1);
  assert.ok(december && december.indexVsOverall !== null && december.indexVsOverall > 1);
  assert.ok(january && january.indexVsOverall !== null && january.indexVsOverall < 1);
});

test("seasonalIndex returns null indexVsOverall for months with no historical data", () => {
  const result = seasonalIndex([{ monthNumber: 1, total: 100 }]);
  const unseenMonth = result.find((r) => r.monthNumber === 6);
  assert.equal(unseenMonth?.indexVsOverall, null);
  assert.equal(unseenMonth?.yearsOfData, 0);
});

test("seasonalIndex averages multiple years of the same calendar month", () => {
  const totals = [
    { monthNumber: 3, total: 100 },
    { monthNumber: 3, total: 200 },
  ];
  const result = seasonalIndex(totals);
  const march = result.find((r) => r.monthNumber === 3);
  assert.equal(march?.average, 150);
  assert.equal(march?.yearsOfData, 2);
});
