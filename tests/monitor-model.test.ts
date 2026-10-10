import assert from "node:assert/strict";
import test from "node:test";
import { initialState, type DemoState } from "../app/demo-context";
import { adjustmentRows, inventoryRows, locationHealth, roDisplayStatus } from "../app/monitor-model";
import { reconcileInventory } from "../app/inventory-engine";

const state = (): DemoState => structuredClone(initialState);

test("inventory monitor exposes exact LPs and keeps trailer custody single-counted", () => {
  const demo = state();
  const rows = inventoryRows(demo);
  const trailerLp = rows.find((row) => row.id === "LP-B-260412");
  assert.ok(trailerLp);
  assert.equal(trailerLp.trailer, "TR-4407");
  assert.equal(trailerLp.location, "IN-TRANSIT:Warehouse A");
  const trailerBucket = demo.balances.find((row) => row.sku === trailerLp.sku && row.locationId === "TRL-4407")!;
  const unassignedTrailer = rows.find((row) => row.id === `UNASSIGNED:${trailerLp.sku}:TRL-4407`);
  assert.equal(trailerBucket.inTransit, trailerLp.quantity);
  assert.equal(unassignedTrailer, undefined);
});

test("inventory monitor searches both warehouses from one connected row model", () => {
  const rows = inventoryRows(state());
  assert.ok(rows.some((row) => row.warehouse === "Warehouse A"));
  assert.ok(rows.some((row) => row.warehouse === "Warehouse B"));
  assert.ok(rows.some((row) => row.id === "LP-A-260901"));
});

test("RO monitor status derives from real lifecycle quantities", () => {
  const demo = state();
  assert.equal(roDisplayStatus(demo.replenishmentOrders.find((ro) => ro.id === "RO-26015")!), "Dropped");
  assert.equal(roDisplayStatus(demo.replenishmentOrders.find((ro) => ro.id === "RO-26016")!), "Partially Dropped");
  assert.equal(roDisplayStatus(demo.replenishmentOrders.find((ro) => ro.id === "RO-26017")!), "Cancelled");
  assert.equal(roDisplayStatus(demo.replenishmentOrders.find((ro) => ro.id === "RO-26014")!), "Exception");
});

test("demand adjustment monitor preserves before, after, actor, and ledger record", () => {
  const demo = state();
  const row = adjustmentRows(demo).find((item) => item.id === "MV-260818");
  assert.ok(row);
  assert.equal(row.previous - row.next, 4);
  assert.equal(row.difference, -4);
  assert.equal(row.actor, "Avery Moss");
  assert.ok(demo.movements.some((movement) => movement.id === row.id && movement.action === "ADJUSTMENT"));
});

test("warehouse health uses configured Min and 75 percent of Max", () => {
  const demo = state();
  const dedicated = demo.locations.find((location) => location.purpose === "Dedicated")!;
  const bucket = demo.balances.find((row) => row.locationId === dedicated.id && row.sku === dedicated.assignedSku)!;
  bucket.reserved = 0; bucket.held = 0; bucket.picked = 0;
  bucket.onHand = dedicated.operationalMin - 1;
  assert.equal(locationHealth(demo, dedicated).state, "Red");
  bucket.onHand = Math.ceil(dedicated.maxQuantity * .75) - 1;
  assert.equal(locationHealth(demo, dedicated).state, "Yellow");
  bucket.onHand = Math.ceil(dedicated.maxQuantity * .75);
  assert.equal(locationHealth(demo, dedicated).state, "Green");
  bucket.onHand = dedicated.maxQuantity + 100;
  assert.equal(locationHealth(demo, dedicated).state, "Green");
});

test("general-purpose locations stay explicitly unconfigured", () => {
  const demo = state();
  const general = demo.locations.find((location) => location.purpose === "General")!;
  assert.equal(locationHealth(demo, general).state, "Not configured");
});

test("connected seeded monitor baseline reconciles", () => {
  const result = reconcileInventory(state());
  assert.equal(result.ok, true, result.errors.join("\n"));
});
