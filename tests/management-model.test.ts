import test from "node:test";
import assert from "node:assert/strict";
import { initialState, type DemoState } from "../app/demo-context";
import { costTotals, employeeActivity, materialRisks, roPerformance } from "../app/management-model";
import { reconcileInventory } from "../app/inventory-engine";

const copy = () => structuredClone(initialState) as DemoState;

test("material risks derive from configured authoritative buckets", () => {
  const state = copy(); const rows = materialRisks(state);
  assert.equal(rows.length, state.materialPlans.length);
  for (const row of rows) {
    const authoritative = state.balances.filter((bucket) => bucket.sku === row.sku && bucket.locationId === row.locationId).reduce((sum, bucket) => sum + Math.max(0, bucket.onHand - bucket.reserved - bucket.held - bucket.picked), 0);
    assert.equal(row.localUsable, authoritative);
  }
});

test("missing consumption configuration is explicit, never guessed", () => {
  const row = materialRisks(copy()).find((item) => item.sku === "NL-FST-005");
  assert.equal(row?.severity, "Insufficient Data");
  assert.equal(row?.coverageHours, null);
});

test("remote stock does not become immediate point-of-use coverage", () => {
  const state = copy(); const plan = state.materialPlans.find((item) => item.sku === "NL-PKG-007")!;
  const before = materialRisks(state).find((item) => item.id === plan.id)!;
  state.balances.push({ sku: plan.sku, locationId: "B-STOR-03", onHand: 50_000, reserved: 0, held: 0, picked: 0, inTransit: 0, lastMovement: "2026-10-09T09:00:00.000Z" });
  const after = materialRisks(state).find((item) => item.id === plan.id)!;
  assert.equal(after.localUsable, before.localUsable);
  assert.ok(after.remoteUsable > before.remoteUsable);
  assert.equal(after.coverageHours, before.coverageHours);
});

test("delaying a supplier arrival cannot improve projected coverage", () => {
  const state = copy(); const shipment = state.supplierShipments.find((item) => item.id === "SH-SUP-26051")!;
  shipment.eta = "2026-10-09T10:00:00.000Z";
  const early = materialRisks(state).find((item) => item.sku === "NL-PKG-007")!;
  shipment.eta = "2026-10-10T12:00:00.000Z"; shipment.status = "Delayed";
  const delayed = materialRisks(state).find((item) => item.sku === "NL-PKG-007")!;
  assert.ok((delayed.coverageHours ?? 0) <= (early.coverageHours ?? 0));
  assert.notEqual(delayed.cause, "Covered");
});

test("trailer custody appears once and does not inflate a warehouse bucket", () => {
  const state = copy(); state.materialPlans.push({ id: "PLAN-TRAILER-CHECK", sku: "NL-PKG-004", warehouse: "Warehouse A", locationId: "A-PACK-01", windows: [{ startHour: 0, endHour: 24, ratePcsPerHour: 12 }], updatedAt: "2026-10-09T09:00:00.000Z", updatedBy: "Test" });
  const row = materialRisks(state).find((item) => item.id === "PLAN-TRAILER-CHECK")!;
  const manifest = state.licensePlates.filter((lp) => state.trailers[0].lpIds.includes(lp.id) && lp.sku === "NL-PKG-004").reduce((sum, lp) => sum + lp.currentQty, 0);
  assert.equal(row.trailerQuantity, manifest);
  assert.equal(row.localUsable, state.balances.filter((bucket) => bucket.sku === "NL-PKG-004" && bucket.locationId === "A-PACK-01").reduce((sum, bucket) => sum + Math.max(0, bucket.onHand - bucket.reserved - bucket.held - bucket.picked), 0));
});

test("RO metrics exclude cancelled work and missing timestamps from on-time success", () => {
  const state = copy(); const metrics = roPerformance(state);
  assert.equal(metrics.cancelled, state.replenishmentOrders.filter((ro) => ro.status === "Cancelled").length);
  assert.ok(metrics.measurable <= metrics.completed);
  assert.ok(metrics.onTimePercent === null || (metrics.onTimePercent >= 0 && metrics.onTimePercent <= 100));
});

test("operational cost separates actual records from estimated exposure", () => {
  const totals = costTotals(copy());
  assert.ok(totals.actual > 0);
  assert.ok(totals.exposure > 0);
  assert.equal(totals.actual, totals.events.filter((event) => event.basis === "Actual recorded").reduce((sum, event) => sum + event.amount, 0));
});

test("employee activity uses attributable ledger and audit events", () => {
  const state = copy(); const rows = employeeActivity(state); const nia = rows.find((row) => row.name === "Nia Cole")!;
  assert.ok(nia.movements > 0);
  assert.ok(nia.roActions > 0);
});

test("management seed data preserves inventory reconciliation", () => {
  const result = reconcileInventory(copy());
  assert.equal(result.ok, true, result.errors.join("\n"));
});
