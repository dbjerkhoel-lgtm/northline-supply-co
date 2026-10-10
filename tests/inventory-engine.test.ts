import assert from "node:assert/strict";
import test from "node:test";
import {
  initialBalances,
  initialLicensePlates,
  initialMovements,
  initialTrailers,
  locations,
  products,
} from "../app/demo-data";
import {
  adjustInventory,
  bulkLicensePlateMove,
  createLicensePlate,
  dispatchTrailer,
  fullLicensePlateMove,
  loadTrailer,
  moveTrailer,
  partialLicensePlateMove,
  receiveTrailer,
  reconcileInventory,
  routeDrop,
  routePick,
  routeReturn,
  setPhysicalInventory,
  setLicensePlateHold,
  type InventoryModel,
} from "../app/inventory-engine";

const base = (): InventoryModel => ({
  products: structuredClone(products),
  locations: structuredClone(locations),
  balances: structuredClone(initialBalances),
  movements: structuredClone(initialMovements),
  licensePlates: structuredClone(initialLicensePlates),
  trailers: structuredClone(initialTrailers),
  processedTokens: [],
  idCounter: 500000,
});

const common = (token: string) => ({
  actor: "QA Operator",
  reason: "Automated scenario",
  reference: "QA-PHASE-1",
  token,
  authorized: true,
  at: "2026-10-09T20:00:00.000Z",
});

test("two distinct LPs can represent the same SKU without duplicating bucket stock", () => {
  const model = base();
  const plates = model.licensePlates.filter((lp) => lp.sku === "NL-PKG-007");
  assert.equal(plates.length, 2);
  assert.notEqual(plates[0].id, plates[1].id);
  const bucket = model.balances.find((row) => row.sku === "NL-PKG-007" && row.locationId === plates[0].locationId)!;
  assert.ok(plates.reduce((sum, lp) => sum + lp.currentQty, 0) <= bucket.onHand);
});

test("full two-scan LP move resolves quantity and preserves network total", () => {
  const model = base();
  const before = reconcileInventory(model).networkTotals["NL-PKG-007"];
  const result = fullLicensePlateMove(model, {
    ...common("full-1"),
    lpId: "LP-A-260901",
    destination: "B-STOR-01",
  });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.model!.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId, "B-STOR-01");
  assert.equal(reconcileInventory(result.model!).networkTotals["NL-PKG-007"], before);
  assert.equal(result.model!.movements[0].action, "FULL_LP_MOVE");
});

test("partial move leaves parent quantity, creates child lineage, and reconciles", () => {
  const model = base();
  const result = partialLicensePlateMove(model, {
    ...common("partial-1"),
    lpId: "LP-A-260902",
    quantity: 1,
    destination: "B-STOR-02",
  });
  assert.equal(result.ok, true, result.message);
  const parent = result.model!.licensePlates.find((lp) => lp.id === "LP-A-260902")!;
  const child = result.model!.licensePlates.find((lp) => lp.id === result.lpId)!;
  assert.equal(parent.currentQty, parent.originalQty - 1);
  assert.equal(child.parentLpId, parent.id);
  assert.equal(child.currentQty, 1);
  assert.equal(reconcileInventory(result.model!).ok, true);
});

test("new LP associates existing loose stock without changing quantity", () => {
  const model = base();
  const bucket = model.balances.find((row) => row.sku === "NL-PKG-007" && row.locationId === "A-BULK-01")!;
  const before = bucket.onHand;
  const result = createLicensePlate(model, {
    ...common("create-1"),
    source: "A-BULK-01",
    sku: "NL-PKG-007",
    quantity: 2,
    packaging: "Pack",
  });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.model!.balances.find((row) => row.sku === "NL-PKG-007" && row.locationId === "A-BULK-01")!.onHand, before);
  assert.equal(result.model!.movements[0].action, "LP_CREATED");
  assert.equal(result.model!.movements[0].quantity, 0);
});

test("partial trailer unload receives only selected LP and leaves remainder in transit", () => {
  const model = base();
  const result = receiveTrailer(model, {
    ...common("trailer-partial-1"),
    trailerId: "TR-4407",
    lpIds: ["LP-B-260412"],
    destination: "A-RECV-01",
  });
  assert.equal(result.ok, true, result.message);
  const trailer = result.model!.trailers.find((item) => item.id === "TR-4407")!;
  assert.equal(trailer.status, "Part received");
  assert.deepEqual(trailer.receivedLpIds, ["LP-B-260412"]);
  assert.equal(result.model!.licensePlates.find((lp) => lp.id === "LP-B-260413")!.status, "In transit");
  assert.equal(reconcileInventory(result.model!).ok, true);
});

test("interwarehouse load, dispatch, and receipt never books destination early", () => {
  let model = base();
  const lpId = "LP-A-260904";
  const sku = model.licensePlates.find((lp) => lp.id === lpId)!.sku;
  const destinationBefore = model.balances.find((row) => row.sku === sku && row.locationId === "B-RECV-01")?.onHand ?? 0;
  const loaded = loadTrailer(model, { ...common("load-1"), lpId, trailerId: "TR-4412" });
  assert.equal(loaded.ok, true, loaded.message);
  model = loaded.model!;
  const dispatched = dispatchTrailer(model, { ...common("dispatch-1"), trailerId: "TR-4412" });
  assert.equal(dispatched.ok, true, dispatched.message);
  model = dispatched.model!;
  assert.equal(model.balances.find((row) => row.sku === sku && row.locationId === "B-RECV-01")?.onHand ?? 0, destinationBefore);
  assert.equal(model.licensePlates.find((lp) => lp.id === lpId)!.status, "In transit");
  const received = receiveTrailer(model, { ...common("receipt-1"), trailerId: "TR-4412", lpIds: [lpId], destination: "B-RECV-01" });
  assert.equal(received.ok, true, received.message);
  assert.equal(received.model!.balances.find((row) => row.sku === sku && row.locationId === "B-RECV-01")!.onHand, destinationBefore + received.model!.licensePlates.find((lp) => lp.id === lpId)!.currentQty);
  assert.equal(reconcileInventory(received.model!).ok, true);
});

test("trailer departure preserves onboard LP custody and total inventory while blocking duplicate dispatch", () => {
  let model = base();
  const trailerId = "TR-4412";
  const lpId = "LP-A-260904";
  const lpBefore = structuredClone(model.licensePlates.find((lp) => lp.id === lpId)!);
  const totalBefore = model.balances.reduce((sum, row) => sum + row.onHand + row.inTransit, 0);
  const loaded = loadTrailer(model, { ...common("release-load-1"), lpId, trailerId });
  assert.equal(loaded.ok, true, loaded.message);
  model = loaded.model!;
  const released = dispatchTrailer(model, { ...common("release-dispatch-1"), trailerId });
  assert.equal(released.ok, true, released.message);
  const departed = released.model!;
  const trailer = departed.trailers.find((item) => item.id === trailerId)!;
  const lp = departed.licensePlates.find((item) => item.id === lpId)!;
  assert.equal(trailer.status, "In transit");
  assert.equal(trailer.lpIds.includes(lpId), true);
  assert.equal(lp.status, "In transit");
  assert.equal(lp.currentQty, lpBefore.currentQty);
  assert.equal(departed.balances.reduce((sum, row) => sum + row.onHand + row.inTransit, 0), totalBefore);
  assert.equal(reconcileInventory(departed).ok, true);
  const duplicate = dispatchTrailer(departed, { ...common("release-dispatch-1"), trailerId });
  assert.equal(duplicate.ok, false);
  assert.match(duplicate.message, /already processed/i);
});

test("hold and release change held quantity with append-only history", () => {
  const model = base();
  const held = setLicensePlateHold(model, { ...common("hold-1"), lpId: "LP-A-260905", hold: true });
  assert.equal(held.ok, true, held.message);
  assert.equal(held.model!.licensePlates.find((lp) => lp.id === "LP-A-260905")!.status, "Held");
  assert.equal(held.model!.movements[0].action, "HOLD");
  const released = setLicensePlateHold(held.model!, { ...common("release-1"), lpId: "LP-A-260905", hold: false });
  assert.equal(released.ok, true, released.message);
  assert.equal(released.model!.movements[0].action, "RELEASE");
});

test("authorized adjustment posts; permission denial and invalid negative do not mutate", () => {
  const model = base();
  const bucket = model.balances.find((row) => row.sku === "NL-PKG-007" && row.locationId === "A-BULK-01")!;
  const allowed = adjustInventory(model, { ...common("adjust-1"), sku: bucket.sku, locationId: bucket.locationId, delta: 2 });
  assert.equal(allowed.ok, true, allowed.message);
  assert.equal(allowed.model!.movements[0].action, "ADJUSTMENT");
  const denied = adjustInventory(model, { ...common("adjust-denied"), authorized: false, sku: bucket.sku, locationId: bucket.locationId, delta: 1 });
  assert.equal(denied.ok, false);
  assert.equal(model.balances.find((row) => row.sku === bucket.sku && row.locationId === bucket.locationId)!.onHand, bucket.onHand);
  const impossible = adjustInventory(model, { ...common("adjust-negative"), sku: bucket.sku, locationId: bucket.locationId, delta: -9999 });
  assert.equal(impossible.ok, false);
});

test("duplicate scan token is rejected and LP history remains searchable", () => {
  const model = base();
  const first = fullLicensePlateMove(model, { ...common("same-scan"), lpId: "LP-A-260901", destination: "B-STOR-01" });
  assert.equal(first.ok, true);
  const duplicate = fullLicensePlateMove(first.model!, { ...common("same-scan"), lpId: "LP-A-260901", destination: "B-STOR-02" });
  assert.equal(duplicate.ok, false);
  assert.match(duplicate.message, /already processed/i);
  const lp = first.model!.licensePlates.find((item) => item.id === "LP-A-260901")!;
  assert.equal(lp.history.length, 1);
  assert.equal(lp.history[0].transactionId, first.transactionId);
});

test("reset-style fresh session remains isolated from prior mutations", () => {
  const original = base();
  const moved = fullLicensePlateMove(original, { ...common("session-a"), lpId: "LP-A-260901", destination: "B-STOR-01" });
  assert.equal(moved.ok, true);
  const fresh = base();
  assert.equal(fresh.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId, original.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId);
  assert.notEqual(fresh.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId, moved.model!.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId);
});

test("route pick moves material into custody through the authoritative ledger", () => {
  const model = base();
  const before = model.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-BULK-01")!.onHand;
  const result = routePick(model, { ...common("ro-pick-1"), reference: "RO-QA-1", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 10 });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.model!.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-BULK-01")!.onHand, before - 10);
  const custody = result.model!.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-CUST-01")!;
  assert.equal(custody.onHand, 10);
  assert.equal(custody.picked, 10);
  assert.equal(result.model!.movements[0].action, "ROUTE_PICK");
  assert.equal(reconcileInventory(result.model!).ok, true);
});

test("route drop releases custody into the min/max destination", () => {
  const picked = routePick(base(), { ...common("ro-pick-2"), reference: "RO-QA-2", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 8 });
  const beforeDestination = picked.model!.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-A01-R01-L01")!.onHand;
  const dropped = routeDrop(picked.model!, { ...common("ro-drop-2"), reference: "RO-QA-2", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-A01-R01-L01", quantity: 8 });
  assert.equal(dropped.ok, true, dropped.message);
  assert.equal(dropped.model!.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-A01-R01-L01")!.onHand, beforeDestination + 8);
  const custody = dropped.model!.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-CUST-01")!;
  assert.equal(custody.onHand, 0);
  assert.equal(custody.picked, 0);
  assert.equal(dropped.model!.movements[0].action, "ROUTE_DROP");
  assert.equal(reconcileInventory(dropped.model!).ok, true);
});

test("dedicated mismatch is blocked unless an authorized compatibility override is supplied", () => {
  const picked = routePick(base(), { ...common("ro-pick-3"), reference: "RO-QA-3", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 4 });
  const blocked = routeDrop(picked.model!, { ...common("ro-drop-blocked"), reference: "RO-QA-3", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-A01-R01-L02", quantity: 4 });
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /dedicated/i);
  const overridden = routeDrop(picked.model!, { ...common("ro-drop-override"), reference: "RO-QA-3", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-A01-R01-L02", quantity: 4, overrideCompatibility: true });
  assert.equal(overridden.ok, true, overridden.message);
  assert.equal(overridden.model!.movements[0].action, "AUTHORIZED_OVERRIDE");
});

test("cancel return uses a posted route return and duplicate tokens remain protected", () => {
  const picked = routePick(base(), { ...common("ro-pick-4"), reference: "RO-QA-4", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 5 });
  const returned = routeReturn(picked.model!, { ...common("ro-return-4"), reference: "RO-QA-4", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-BULK-01", quantity: 5 });
  assert.equal(returned.ok, true, returned.message);
  assert.equal(returned.model!.movements[0].action, "ROUTE_RETURN");
  const duplicate = routeReturn(returned.model!, { ...common("ro-return-4"), reference: "RO-QA-4", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-BULK-01", quantity: 5 });
  assert.equal(duplicate.ok, false);
  assert.match(duplicate.message, /already processed/i);
  assert.equal(reconcileInventory(returned.model!).ok, true);
});

test("all authoritative seed quantities and movement units use pieces", () => {
  assert.ok(initialBalances.every((row) => Number.isInteger(row.onHand) && Number.isInteger(row.reserved)));
  assert.ok(initialMovements.every((movement) => movement.unit === "pcs"));
  const gloves = products.find((product) => product.sku === "NL-PPE-001")!;
  assert.equal(gloves.reorder % gloves.packaging.piecesPerBox, 0);
});

test("bulk move supports the single-LP fast path and preserves quantity", () => {
  const model = base(); const before = reconcileInventory(model).networkTotals["NL-PKG-007"];
  const result = bulkLicensePlateMove(model, { ...common("bulk-one"), lpIds: ["LP-A-260901"], destination: "B-STOR-01" });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.model!.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId, "B-STOR-01");
  assert.equal(reconcileInventory(result.model!).networkTotals["NL-PKG-007"], before);
});

test("bulk move posts each same-SKU LP atomically with individual audit entries", () => {
  const model = base(); const beforeCount = model.movements.length;
  const result = bulkLicensePlateMove(model, { ...common("bulk-two"), lpIds: ["LP-A-260901", "LP-A-260902"], destination: "B-STOR-01" });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.model!.movements.length, beforeCount + 2);
  assert.deepEqual(result.model!.movements.slice(0, 2).map((movement) => movement.lpId).sort(), ["LP-A-260901", "LP-A-260902"]);
  assert.equal(reconcileInventory(result.model!).ok, true);
});

test("mixed-SKU bulk move is rejected without discarding or mutating selections", () => {
  const model = base(); const before = structuredClone(model);
  const result = bulkLicensePlateMove(model, { ...common("bulk-mixed"), lpIds: ["LP-A-260901", "LP-A-260903"], destination: "B-STOR-01" });
  assert.equal(result.ok, false); assert.match(result.message, /one part number/i);
  assert.deepEqual(model, before);
});

test("bulk move validates the whole batch before returning any posted state", () => {
  const model = base(); const result = bulkLicensePlateMove(model, { ...common("bulk-invalid"), lpIds: ["LP-A-260901", "LP-A-260902"], destination: "B-INACTIVE-01" });
  assert.equal(result.ok, false); assert.equal(result.model, undefined);
  assert.equal(model.licensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId, initialLicensePlates.find((lp) => lp.id === "LP-A-260901")!.locationId);
});

test("physical quantity adjustment accepts zero for an uncommitted bucket", () => {
  const model = base(); const bucket = model.balances.find((row) => row.onHand > 0 && row.reserved === 0 && row.held === 0 && row.picked === 0 && !model.licensePlates.some((lp) => lp.sku === row.sku && lp.locationId === row.locationId))!;
  const result = setPhysicalInventory(model, { ...common("physical-zero"), sku: bucket.sku, locationId: bucket.locationId, actualQuantity: 0 });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.model!.balances.find((row) => row.sku === bucket.sku && row.locationId === bucket.locationId)!.onHand, 0);
  assert.equal(result.model!.movements[0].unit, "pcs");
});

test("physical adjustment permission denial does not mutate stock", () => {
  const model = base(); const bucket = model.balances.find((row) => row.onHand > 5 && row.reserved === 0 && row.held === 0)!; const before = bucket.onHand;
  const result = setPhysicalInventory(model, { ...common("physical-denied"), authorized: false, sku: bucket.sku, locationId: bucket.locationId, actualQuantity: before - 1 });
  assert.equal(result.ok, false); assert.equal(bucket.onHand, before);
});

test("piece-based route custody supports multiple independent picks", () => {
  let model = base();
  const first = routePick(model, { ...common("route-multi-a"), reference: "RO-A", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 12 }); assert.equal(first.ok, true); model = first.model!;
  const second = routePick(model, { ...common("route-multi-b"), reference: "RO-B", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 18 }); assert.equal(second.ok, true);
  const custody = second.model!.balances.find((row) => row.sku === "NL-PPE-001" && row.locationId === "A-CUST-01")!;
  assert.equal(custody.picked, 30); assert.equal(custody.onHand, 30);
});

test("duplicate route pick is prevented by its transaction token", () => {
  const model = base(); const first = routePick(model, { ...common("route-duplicate"), reference: "RO-DUP", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 10 });
  const duplicate = routePick(first.model!, { ...common("route-duplicate"), reference: "RO-DUP", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 10 });
  assert.equal(duplicate.ok, false); assert.match(duplicate.message, /already processed/i);
});

test("route handoff allows a different actor to drop previously picked custody", () => {
  const picked = routePick(base(), { ...common("handoff-pick"), actor: "Associate A", reference: "RO-HANDOFF", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 10 });
  const dropped = routeDrop(picked.model!, { ...common("handoff-drop"), actor: "Associate B", reference: "RO-HANDOFF", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-A01-R01-L01", quantity: 10 });
  assert.equal(dropped.ok, true, dropped.message); assert.equal(dropped.model!.movements[0].actor, "Associate B"); assert.equal(dropped.model!.movements[1].actor, "Associate A");
});

test("create LP requires unassigned bucket stock and generates a unique ID", () => {
  const model = base(); const result = createLicensePlate(model, { ...common("unique-lp"), source: "A-BULK-01", sku: "NL-PKG-007", quantity: 1, packaging: "Pack" });
  assert.equal(result.ok, true, result.message); assert.ok(result.lpId); assert.equal(model.licensePlates.some((lp) => lp.id === result.lpId), false);
});

test("create LP rejects quantity above eligible unassigned stock without increasing inventory", () => {
  const model = base(); const bucket = model.balances.find((row) => row.sku === "NL-PKG-007" && row.locationId === "A-BULK-01")!; const plated = model.licensePlates.filter((lp) => lp.sku === bucket.sku && lp.locationId === bucket.locationId && lp.status !== "Depleted").reduce((sum, lp) => sum + lp.currentQty, 0); const before = reconcileInventory(model).networkTotals[bucket.sku];
  const result = createLicensePlate(model, { ...common("lp-over-eligible"), source: bucket.locationId, sku: bucket.sku, quantity: bucket.onHand - plated + 1, packaging: "Pack" });
  assert.equal(result.ok, false); assert.match(result.message, /unassociated pieces/i); assert.equal(reconcileInventory(model).networkTotals[bucket.sku], before);
});

test("reconciliation proves conservation after a move, route pick/drop, and return sequence", () => {
  let model = base(); const before = reconcileInventory(model).networkTotals;
  model = bulkLicensePlateMove(model, { ...common("conserve-bulk"), lpIds: ["LP-A-260901"], destination: "B-STOR-01" }).model!;
  model = routePick(model, { ...common("conserve-pick"), reference: "RO-C", sku: "NL-PPE-001", source: "A-BULK-01", custodyLocation: "A-CUST-01", quantity: 10 }).model!;
  model = routeReturn(model, { ...common("conserve-return"), reference: "RO-C", sku: "NL-PPE-001", custodyLocation: "A-CUST-01", destination: "A-BULK-01", quantity: 10 }).model!;
  const after = reconcileInventory(model); assert.equal(after.ok, true); assert.deepEqual(after.networkTotals, before);
});

test("inactive locations remain blocked in the unified movement engine", () => {
  const result = fullLicensePlateMove(base(), { ...common("inactive-destination"), lpId: "LP-A-260901", destination: "B-INACTIVE-01" });
  assert.equal(result.ok, false); assert.match(result.message, /inactive/i);
});

test("trailer relocation preserves manifest custody and records actor, route, and timestamp", () => {
  const model = base(); const trailer = model.trailers.find((item) => item.id === "TR-4407")!; const lpSnapshot = trailer.lpIds.map((id) => structuredClone(model.licensePlates.find((lp) => lp.id === id)!)); const balances = structuredClone(model.balances); const at = "2026-10-09T18:45:00.000Z";
  const result = moveTrailer(model, { ...common("trailer-move"), at, trailerId: trailer.id, destination: "A-RECV-01" });
  assert.equal(result.ok, true, result.message);
  const moved = result.model!.trailers.find((item) => item.id === trailer.id)!;
  assert.equal(moved.yardLocationId, "A-RECV-01");
  assert.deepEqual(moved.lpIds, trailer.lpIds);
  assert.deepEqual(moved.receivedLpIds, trailer.receivedLpIds);
  assert.deepEqual(moved.history[0], { at, actor: "QA Operator", action: "MOVE", source: "IN-TRANSIT:Warehouse A", destination: "A-RECV-01", status: "Loaded", note: "2 manifest LPs remained in trailer custody." });
  assert.deepEqual(result.model!.balances, balances);
  for (const before of lpSnapshot) assert.deepEqual(result.model!.licensePlates.find((lp) => lp.id === before.id), before);
});

test("trailer relocation rejects incompatible destinations, docked trailers, and unauthorized actors", () => {
  const incompatible = moveTrailer(base(), { ...common("trailer-bad-location"), trailerId: "TR-4412", destination: "A-A01-R01-L01" });
  assert.equal(incompatible.ok, false); assert.match(incompatible.message, /trailer-compatible/i);
  const dockedModel = base(); const docked = dockedModel.trailers.find((item) => item.id === "TR-4412")!; docked.dockId = "A-DOCK-01"; docked.yardLocationId = "A-DOCK-01";
  const occupied = moveTrailer(dockedModel, { ...common("trailer-docked"), trailerId: "TR-4412", destination: "B-DISP-01" });
  assert.equal(occupied.ok, false); assert.match(occupied.message, /Dock Monitor/i);
  const denied = moveTrailer(base(), { ...common("trailer-denied"), authorized: false, trailerId: "TR-4412", destination: "B-DISP-01" });
  assert.equal(denied.ok, false); assert.match(denied.message, /cannot move trailers/i);
});

test("absolute physical count cannot undercut reserved, held, or picked commitments", () => {
  const model = base(); const bucket = model.balances.find((row) => row.reserved + row.held + row.picked > 0)!;
  const result = setPhysicalInventory(model, { ...common("physical-commitment"), sku: bucket.sku, locationId: bucket.locationId, actualQuantity: 0 });
  assert.equal(result.ok, false); assert.match(result.message, /committed stock/i);
});
