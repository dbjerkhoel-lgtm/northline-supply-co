import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { initialState } from "../app/demo-context";
import { bulkLicensePlateMove, type InventoryModel } from "../app/inventory-engine";
import { roElapsedMinutes } from "../app/management-model";
import { bulkMoveSubmission, WarehouseFloorNav, WarehouseV3Body } from "../app/warehouse-v3";

test("More Tools and legacy trailer receiving render their fallback workspace", () => {
  const nav = renderToStaticMarkup(createElement(WarehouseFloorNav, { path: "/warehouse" }));
  const tools = [...nav.slice(nav.indexOf("MORE TOOLS")).matchAll(/href="([^"]+)"/g)].map(match => match[1]);
  assert.equal(tools.length, 6);
  for (const path of [...tools, "/warehouse/trailer-receive"]) {
    const markup = renderToStaticMarkup(createElement(WarehouseV3Body, { path }, "existing tool"));
    assert.equal(markup, "existing tool", path);
  }
});

test("a new bulk move can repeat a previous path, but a retry cannot move the LP twice", () => {
  let model: InventoryModel = structuredClone(initialState);
  const originalMoves = model.movements.length;
  const lpIds = ["LP-A-260901"];
  const submit = (destination: string) => ({
    ...bulkMoveSubmission(lpIds, destination, model.idCounter),
    authorized: true, actor: "Theo Grant", reason: "Bulk LP move", reference: "Warehouse Floor",
  });
  const move = (submission: ReturnType<typeof submit>) => {
    const result = bulkLicensePlateMove(model, submission);
    assert.ok(result.model, result.message);
    model = result.model;
    assert.equal(model.licensePlates.find(lp => lp.id === lpIds[0])?.locationId, submission.destination);
  };
  const first = submit("B-STOR-01");
  assert.equal(submit("B-STOR-01").token, first.token);
  move(first);
  move(submit("A-BULK-01"));
  const retry = bulkLicensePlateMove(model, first);
  assert.equal(retry.ok, false);
  assert.match(retry.message, /already processed/i);
  const third = submit("B-STOR-01");
  assert.notEqual(third.token, first.token);
  move(third);
  assert.equal(model.movements.length, originalMoves + 3);
});

test("My Route and Hot Calls share elapsed minutes for seeded and session work", () => {
  const now = Date.parse("2026-12-12T10:12:00.000Z");
  const seed = initialState.replenishmentOrders.find(order => order.id === "RO-26019")!;
  assert.equal(roElapsedMinutes(seed, now), 25);
  const session = { id: "RO-NEW", createdAt: new Date(now).toISOString() };
  assert.equal(roElapsedMinutes(session, now), 0);
  assert.equal(roElapsedMinutes(session, now + 180_000), 3);
  assert.equal(roElapsedMinutes(session, now - 60_000), 0);
});
