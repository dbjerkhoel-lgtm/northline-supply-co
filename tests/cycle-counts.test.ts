import assert from "node:assert/strict";
import test from "node:test";
import { countReading, initialState, repairSeedCount } from "../app/demo-context";
import { reconcileInventory } from "../app/inventory-engine";

test("CC-117 verifies the remaining pieces after the existing four-piece adjustment", () => {
  const state = structuredClone(initialState);
  const count = state.counts.find(c => c.id === "CC-117")!;
  const movement = state.movements.find(m => m.id === "MV-260818")!;
  const stock = state.balances.find(b => b.locationId === count.locationId && b.sku === count.sku)!;
  assert.equal(count.locationId, "A-C03-R03-L01");
  assert.equal(count.sku, "NL-FST-005");
  assert.equal(count.status, "Recount");
  assert.equal(count.variance, -4);
  assert.equal(count.expected, stock.onHand);
  assert.equal(stock.onHand, 668);
  assert.equal(movement.afterSource, stock.onHand);
  assert.equal(state.exceptions.find(e => e.relatedRecord === count.id)?.location, stock.locationId);
  assert.ok(state.shiftPassdowns.find(p => p.id === "PASS-26008-A")?.nextAction.includes(stock.locationId));
  assert.equal(countReading(stock.onHand, 668).status, "Resolved");
  assert.equal(reconcileInventory(state).ok, true);
});

test("only a match resolves without correction, and larger differences require approval", () => {
  for (const delta of [-3, -2, -1, 0, 1, 2, 3]) {
    const reading = countReading(668, 668 + delta);
    assert.equal(reading.variance, delta);
    assert.equal(reading.status, delta === 0 ? "Resolved" : Math.abs(delta) > 2 ? "Pending approval" : "Recount");
  }
  assert.equal(countReading(668, 0).status, "Pending approval");
  const open = initialState.counts.find(c => c.id === "CC-118")!;
  assert.equal(open.status, "Open");
  assert.equal(open.counted, undefined);
  assert.deepEqual(countReading(open.expected, 12), { expected: 1200, counted: 12, variance: -1188, status: "Pending approval" });
});

test("a returning v12 tab gets one targeted repair without losing records or resetting CC-118", () => {
  const old = structuredClone(initialState);
  const count = old.counts.find(c => c.id === "CC-117")!;
  Object.assign(count, {locationId: "A-A02-R02-L01", expected: 22, counted: 18});
  const other = old.counts.find(c => c.id === "CC-118")!;
  Object.assign(other, {counted: 12, variance: -1188, status: "Pending approval"});
  const issue = old.exceptions.find(e => e.id === "EX-207")!;
  Object.assign(issue, {location: count.locationId, relatedRecord: undefined, notes: "Custom shift note"});
  const followup = old.shiftPassdowns.find(p => p.id === "PASS-26008-A")!;
  followup.nextAction = "Recount A-A02-R02-L01 before replenishment release.";
  const repaired = repairSeedCount(old);
  assert.equal(repaired.counts.find(c => c.id === "CC-117")?.expected, 668);
  assert.equal(repaired.counts.find(c => c.id === "CC-117")?.locationId, "A-C03-R03-L01");
  assert.deepEqual(repaired.counts.find(c => c.id === "CC-118"), other);
  assert.equal(repaired.exceptions.find(e => e.id === issue.id)?.notes, issue.notes);
  assert.equal(repaired.exceptions.find(e => e.id === issue.id)?.location, "A-C03-R03-L01");
  assert.ok(repaired.shiftPassdowns.find(p => p.id === followup.id)?.nextAction.includes("A-C03-R03-L01"));
  assert.deepEqual(repaired.audit.slice(1), old.audit);
  assert.match(repaired.audit[0].detail, /expected 22, counted 18/);
  assert.equal(repaired.movements, old.movements);
  assert.equal(repaired.balances, old.balances);
  assert.equal(repairSeedCount(repaired), repaired);
  assert.equal(repairSeedCount(initialState), initialState);
});
