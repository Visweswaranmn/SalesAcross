import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Request, Response } from "express";
import { authorize } from "./auth";
import { AccessTokenPayload } from "../types";

function makeRes() {
  const res: Partial<Response> & { statusCode?: number; body?: unknown } = {};
  res.status = function (code: number) {
    res.statusCode = code;
    return res as Response;
  };
  res.json = function (payload: unknown) {
    res.body = payload;
    return res as Response;
  };
  return res as Response & { statusCode?: number; body?: unknown };
}

function makeReq(user?: AccessTokenPayload) {
  return { user } as Request;
}

test("authorize rejects unauthenticated requests with 401", () => {
  const req = makeReq(undefined);
  const res = makeRes();
  let nextCalled = false;

  authorize("admin")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test("authorize rejects a role not in the allow-list with 403", () => {
  const req = makeReq({ sub: "u1", role: "sales_executive", name: "Exec", email: "e@x.com" });
  const res = makeRes();
  let nextCalled = false;

  authorize("admin", "sales_manager")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test("authorize calls next() for an allowed role", () => {
  const req = makeReq({ sub: "u1", role: "sales_manager", name: "Mgr", email: "m@x.com" });
  const res = makeRes();
  let nextCalled = false;

  authorize("admin", "sales_manager")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test("authorize allows admin when only admin is permitted", () => {
  const req = makeReq({ sub: "u1", role: "admin", name: "Admin", email: "a@x.com" });
  const res = makeRes();
  let nextCalled = false;

  authorize("admin")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});
