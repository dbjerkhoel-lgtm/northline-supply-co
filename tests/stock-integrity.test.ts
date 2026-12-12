import assert from "node:assert/strict";
import test from "node:test";
import { initialState, repairSeedCount, type DemoState } from "../app/demo-context";
import { adjustInventory, plateCoverage, postBucketTransfer, reconcileInventory, setPhysicalInventory } from "../app/inventory-engine";
import { adjustmentRows, inventoryRows } from "../app/monitor-model";

const input = {
  sku: "NL-PKG-007", locationId: "A-BULK-01", actor: "Avery Moss",
  reason: "Physical recount", reference: "Warehouse physical adjustment", token: "recount", authorized: true,
};

function tapeStock(state: DemoState) {
  return state.balances.find((b) => b.sku === input.sku && b.locationId === input.locationId)!;
}

function tapeTotal(state: DemoState) {
  return inventoryRows(state).filter((row) => row.sku === input.sku && row.location === input.locationId)
    .reduce((total, row) => total + row.quantity, 0);
}

test("a bucket correction cannot erase 72 labeled pieces or change LP history", () => {
  const state = structuredClone(initialState);
  const bucket = tapeStock(state);
  assert.equal(bucket.onHand, 576);
  assert.equal(plateCoverage(state, bucket).onHand, 168);
  for (const attempt of [
    setPhysicalInventory(state, { ...input, actualQuantity: 96 }),
    adjustInventory(state, { ...input, delta: -480 }),
    postBucketTransfer(state, { ...input, source: input.locationId, destination: "A-PACK-01", quantity: 480, action: "TRANSFER" }),
  ]) {
    assert.equal(attempt.ok, false);
    assert.match(attempt.message, /LPs.*168 pcs/);
    assert.equal(attempt.model, undefined);
  }
  assert.deepEqual(state, initialState);
  assert.equal(tapeTotal(state), bucket.onHand);
  const denied = setPhysicalInventory(state, { ...input, actualQuantity: 168, authorized: false });
  assert.equal(denied.ok, false);
  const posted = setPhysicalInventory(state, { ...input, actualQuantity: 168 });
  assert.ok(posted.ok, posted.message);
  const updated = posted.model as DemoState;
  assert.equal(tapeTotal(updated), 168);
  assert.equal(tapeStock(updated).onHand, 168);
  assert.deepEqual(updated.licensePlates, state.licensePlates);
  assert.equal(adjustmentRows(updated)[0].difference, -408);
  assert.equal(reconcileInventory(updated).ok, true);
});

test("stale sessions flag aggregate LP overages separately for stored and in-transit material", () => {
  const state = structuredClone(initialState);
  const bucket = tapeStock(state);
  bucket.onHand = 96;
  bucket.inTransit = 72; // Combining custody types would mask this discrepancy.
  const trailer = state.licensePlates.find((lp) => lp.status === "In transit")!;
  state.licensePlates.push({ ...trailer, id: "LP-CHECK" });
  const result = reconcileInventory(state);
  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /NL-PKG-007.*168 pcs.*96 pcs/);
  assert.match(result.errors.join(" "), /TRL-4407.*240 pcs.*120 pcs.*in transit/);
});

test("CC-118 can approve a count of 12 against the actual dedicated aisle B bucket", () => {
  const state = structuredClone(initialState);
  const count = state.counts.find((row) => row.id === "CC-118")!;
  const location = state.locations.find((row) => row.id === count.locationId)!;
  const placement = (model: DemoState) => model.balances.find((row) => row.sku === count.sku && row.locationId === count.locationId)!;
  const bucket = placement(state);
  assert.equal(location.assignedSku, count.sku);
  assert.equal(count.expected, bucket.onHand);
  assert.equal(count.expected, 1200);
  const approval = {
    ...input, sku: count.sku, locationId: count.locationId, reference: count.id,
    token: `count:${count.id}:approval`, delta: 12 - bucket.onHand, reason: "Approved cycle-count variance",
  };
  const result = adjustInventory(state, approval);
  assert.ok(result.ok, result.message);
  const updated = result.model as DemoState;
  assert.equal(updated.movements[0].reference, count.id);
  assert.equal(adjustmentRows(updated)[0].next, 12);
  assert.equal(placement(updated).onHand, 12);
  assert.equal(adjustInventory(updated, approval).ok, false);
  assert.equal(reconcileInventory(updated).ok, true);
});

test("only the legacy CC-118 pairing reopens, preserving the old submission as evidence", () => {
  const old = structuredClone(initialState);
  const count = old.counts.find((row) => row.id === "CC-118")!;
  Object.assign(count, { sku: "NL-PKG-004", expected: 2070, counted: 12, variance: -2058, status: "Pending approval" });
  const repaired = repairSeedCount(old);
  assert.deepEqual(repaired.counts, initialState.counts);
  assert.equal(repaired.balances, old.balances);
  assert.equal(repaired.movements, old.movements);
  assert.deepEqual(repaired.audit.slice(1), old.audit);
  assert.match(repaired.audit[0].detail, /NL-PKG-004.*counted 12/);
  assert.equal(repairSeedCount(repaired), repaired);
  assert.equal(repairSeedCount(initialState), initialState);
});
