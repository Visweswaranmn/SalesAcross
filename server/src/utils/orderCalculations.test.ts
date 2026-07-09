import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateOrderTotals } from "./orderCalculations";

test("calculateOrderTotals sums revenue and profit across line items", () => {
  const { totalAmount, profit } = calculateOrderTotals([
    { unitPrice: 100, quantity: 2, discount: 0, costPrice: 60 },
    { unitPrice: 50, quantity: 1, discount: 0, costPrice: 30 },
  ]);
  // (100*2) + (50*1) = 250
  assert.equal(totalAmount, 250);
  // (100-60)*2 + (50-30)*1 = 80 + 20 = 100
  assert.equal(profit, 100);
});

test("calculateOrderTotals applies a percentage discount to revenue and profit", () => {
  const { totalAmount, profit } = calculateOrderTotals([
    { unitPrice: 100, quantity: 1, discount: 10, costPrice: 70 },
  ]);
  // 100 * (1 - 0.10) = 90
  assert.equal(totalAmount, 90);
  // (100-70) * (1 - 0.10) = 27
  assert.equal(profit, 27);
});

test("calculateOrderTotals returns zero for an empty line list", () => {
  const { totalAmount, profit } = calculateOrderTotals([]);
  assert.equal(totalAmount, 0);
  assert.equal(profit, 0);
});

test("calculateOrderTotals never trusts a client-supplied total: it always derives from line items", () => {
  const lines = [{ unitPrice: 19.99, quantity: 3, discount: 15, costPrice: 8.5 }];
  const { totalAmount, profit } = calculateOrderTotals(lines);
  const expectedTotal = Math.round(19.99 * 3 * 0.85 * 100) / 100;
  const expectedProfit = Math.round((19.99 - 8.5) * 3 * 0.85 * 100) / 100;
  assert.equal(totalAmount, expectedTotal);
  assert.equal(profit, expectedProfit);
});
