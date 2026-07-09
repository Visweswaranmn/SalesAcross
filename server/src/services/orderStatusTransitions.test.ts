import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidStatusTransition } from "./orderStatusTransitions";

test("allows the next step in the forward workflow", () => {
  assert.equal(isValidStatusTransition("pending", "processing"), true);
  assert.equal(isValidStatusTransition("processing", "shipped"), true);
  assert.equal(isValidStatusTransition("shipped", "delivered"), true);
});

test("rejects skipping ahead in the forward workflow", () => {
  assert.equal(isValidStatusTransition("pending", "shipped"), false);
  assert.equal(isValidStatusTransition("pending", "delivered"), false);
});

test("rejects moving backwards", () => {
  assert.equal(isValidStatusTransition("shipped", "processing"), false);
  assert.equal(isValidStatusTransition("delivered", "shipped"), false);
});

test("allows cancellation from any pre-delivery stage", () => {
  assert.equal(isValidStatusTransition("pending", "cancelled"), true);
  assert.equal(isValidStatusTransition("processing", "cancelled"), true);
  assert.equal(isValidStatusTransition("shipped", "cancelled"), true);
});

test("rejects cancellation once delivered", () => {
  assert.equal(isValidStatusTransition("delivered", "cancelled"), false);
});

test("rejects any transition out of terminal states", () => {
  assert.equal(isValidStatusTransition("cancelled", "pending"), false);
  assert.equal(isValidStatusTransition("delivered", "pending"), false);
  assert.equal(isValidStatusTransition("returned", "delivered"), false);
});

test("rejects manually setting returned - only the refund workflow can do that", () => {
  assert.equal(isValidStatusTransition("delivered", "returned"), false);
});

test("rejects a no-op transition to the same status", () => {
  assert.equal(isValidStatusTransition("pending", "pending"), false);
});
