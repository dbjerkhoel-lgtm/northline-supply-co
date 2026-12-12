"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  initialAudit, initialBalances, initialCounts, initialDocks, initialExceptions, initialLicensePlates,
  initialMovements, initialOrders, initialPOs, initialReplenishmentOrders, initialRoutes, initialTasks, initialTrailers, locations,
  initialCostEvents, initialCostSettings, initialDowntimeEvents, initialMaterialPlans, initialShiftPassdowns, initialSupplierShipments,
  products, team, type Audit, type Balance, type CycleCount, type Dock, type ExceptionItem,
  type LicensePlate, type Location, type Movement, type Order, type Product,
  type CostEvent, type CostSettings, type DowntimeEvent, type MaterialPlan, type MaterialRoute, type PurchaseOrder,
  type ReplenishmentOrder, type ShiftPassdown, type SupplierShipment, type Task, type TeamMember, type Trailer,
} from "./demo-data";
import {
  adjustInventory, availableQuantity, bulkLicensePlateMove, createLicensePlate, dispatchTrailer as dispatchTrailerEngine,
  fullLicensePlateMove, loadTrailer as loadTrailerEngine, partialLicensePlateMove,
  moveTrailer as moveTrailerEngine, postBucketTransfer, receiveExternal, receiveTrailer as receiveTrailerEngine,
  reconcileInventory, routeDrop as routeDropEngine, routePick as routePickEngine,
  routeReturn as routeReturnEngine, setLicensePlateHold, setPhysicalInventory, type EngineResult, type InventoryModel,
} from "./inventory-engine";
import { salesUnitsToPieces } from "./quantity-model";

type Guide = { kind: "move" | "fulfill"; active: boolean; step: number; complete: boolean };
export type DemoState = InventoryModel & {
  schemaVersion: 6; products: Product[]; locations: Location[]; balances: Balance[];
  movements: Movement[]; licensePlates: LicensePlate[]; trailers: Trailer[]; orders: Order[];
  purchaseOrders: PurchaseOrder[]; tasks: Task[]; exceptions: ExceptionItem[];
  counts: CycleCount[]; routes: MaterialRoute[]; replenishmentOrders: ReplenishmentOrder[]; docks: Dock[];
  team: TeamMember[]; actingMemberId: string; audit: Audit[];
  materialPlans: MaterialPlan[]; supplierShipments: SupplierShipment[]; costSettings: CostSettings;
  costEvents: CostEvent[]; downtimeEvents: DowntimeEvent[]; shiftPassdowns: ShiftPassdown[];
  cart: { sku: string; qty: number }[]; guide: Guide;
  cms: { announcement: string; heroTitle: string; heroBody: string; published: boolean; nav: Record<string, boolean>; seoTitle: string; seoDescription: string };
};

const clone = <T,>(value: T): T => structuredClone(value);
const now = () => new Date().toISOString();
let runtimeCounter = 0;
const id = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${++runtimeCounter}`;

export const initialState: DemoState = {
  schemaVersion: 6,
  products: clone(products), locations: clone(locations), balances: clone(initialBalances),
  movements: clone(initialMovements), licensePlates: clone(initialLicensePlates),
  trailers: clone(initialTrailers), processedTokens: [], idCounter: 261000,
  orders: clone(initialOrders), purchaseOrders: clone(initialPOs), tasks: clone(initialTasks),
  exceptions: clone(initialExceptions), counts: clone(initialCounts), routes: clone(initialRoutes),
  replenishmentOrders: clone(initialReplenishmentOrders), docks: clone(initialDocks), team: clone(team),
  actingMemberId: "TM-01", audit: clone(initialAudit), cart: [],
  materialPlans: clone(initialMaterialPlans), supplierShipments: clone(initialSupplierShipments),
  costSettings: clone(initialCostSettings), costEvents: clone(initialCostEvents),
  downtimeEvents: clone(initialDowntimeEvents), shiftPassdowns: clone(initialShiftPassdowns),
  guide: { kind: "move", active: false, step: 0, complete: false },
  cms: {
    announcement: "Regional wholesale fulfillment · Fictional interactive demonstration",
    heroTitle: "SUPPLY THAT KEEPS BUSINESS MOVING.",
    heroBody: "Reliable products, organized fulfillment, and distribution built around the businesses that depend on us.",
    published: true, nav: { products: true, industries: true, services: true, about: true, contact: true },
    seoTitle: "NORTHLINE SUPPLY CO. · Wholesale Distribution",
    seoDescription: "A fictional wholesale distribution and warehouse operations demonstration by Hands in the Smoke.",
  },
};

type ReceiptInput = { poId: string; lines: { sku: string; qty: number; damaged: number }[]; token: string };
type ActionResult = { ok: boolean; message: string; movementId?: string; lpId?: string };
type ContextValue = {
  state: DemoState; actor: TeamMember; toast: string; clearToast: () => void; reset: () => void;
  allowed: (area: string, action?: string) => boolean; balanceFor: (sku: string, location?: string) => Balance[];
  available: (bucket: Balance) => number; reconciliation: ReturnType<typeof reconcileInventory>;
  addCart: (sku: string, qty: number) => void; removeCart: (sku: string) => void;
  submitOrder: (contact: { name: string; email: string }) => string; allocateOrder: (orderId: string) => ActionResult;
  moveStock: (input: { sku: string; source: string; destination: string; qty: number; reason?: string; reference?: string }) => ActionResult;
  moveLicensePlate: (input: { lpId: string; destination: string; token: string }) => ActionResult;
  bulkMoveLicensePlates: (input: { lpIds: string[]; destination: string; token: string }) => ActionResult;
  partialMoveLicensePlate: (input: { lpId: string; quantity: number; destination: string; token: string; reason: string }) => ActionResult;
  createLP: (input: { source: string; sku: string; quantity: number; packaging: LicensePlate["packaging"]; reason: string; token: string }) => ActionResult;
  holdLP: (lpId: string, hold: boolean, reason: string, token: string) => ActionResult;
  adjustBucket: (sku: string, locationId: string, delta: number, reason: string, token: string) => ActionResult;
  setPhysicalBucket: (sku: string, locationId: string, actualQuantity: number, reason: string, token: string) => ActionResult;
  loadTrailer: (lpId: string, trailerId: string, token: string) => ActionResult;
  dispatchTrailer: (trailerId: string, token: string) => ActionResult;
  receiveTrailer: (trailerId: string, lpIds: string[], destination: string, token: string) => ActionResult;
  moveTrailer: (trailerId: string, destination: string, token: string) => ActionResult;
  checkInTrailer: (trailerId: string, dockId: string) => ActionResult;
  releaseTrailer: (trailerId: string, nextDestination: string) => ActionResult;
  receivePO: (input: ReceiptInput) => ActionResult; completePutaway: (taskId: string, destination: string) => ActionResult;
  pickLine: (orderId: string, sku: string, location: string, qty: number) => ActionResult;
  markPacked: (orderId: string) => void; dispatch: (orderId: string) => void;
  submitCount: (countId: string, qty: number) => boolean; approveCount: (countId: string) => void;
  resolveException: (exceptionId: string, note: string) => void; createPO: (sku: string, qty: number) => void;
  createReplenishmentOrder: (input: { kind: "Standard" | "Hot Call"; sku: string; source: string; destination: string; qty: number; routeId: string; reason: string }) => ActionResult;
  assignReplenishmentOrder: (roId: string, assignee: string) => ActionResult;
  pickReplenishmentOrder: (roId: string, sourceScan: string, skuScan: string, qty: number) => ActionResult;
  dropReplenishmentOrder: (roId: string, destinationScan: string, qty: number) => ActionResult;
  cancelReplenishmentOrder: (roId: string, reason: string) => ActionResult;
  authorizeReplenishmentOverride: (roId: string, reason: string) => ActionResult;
  updateException: (exceptionId: string, patch: { status?: ExceptionItem["status"]; owner?: string; note?: string }) => ActionResult;
  updateShipmentEta: (shipmentId: string, eta: string, reason: string) => ActionResult;
  receiveSupplierShipment: (shipmentId: string, sku: string, quantity: number) => ActionResult;
  escalateMaterialRisk: (planId: string, note: string) => ActionResult;
  recordDowntime: (input: { area: string; reason: string; sku?: string; roId?: string; actual: boolean }) => ActionResult;
  recordCost: (input: { category: CostEvent["category"]; record: string; description: string; amount: number; basis: CostEvent["basis"] }) => ActionResult;
  updateCostSettings: (patch: Partial<CostSettings>) => ActionResult;
  savePassdown: (input: { shift: string; notes: string; owner: string; priority: ShiftPassdown["priority"]; nextAction: string; attachmentName?: string }) => ActionResult;
  setActor: (id: string) => void; updatePermissions: (memberId: string, area: string, enabled: boolean) => void;
  updateLocation: (action: "add" | "toggle", payload: { id: string; zone?: string }) => ActionResult;
  updateProduct: (sku: string, patch: Partial<Product>) => void;
  updateCMS: (patch: Partial<DemoState["cms"]>, publish?: boolean) => void;
  startGuide: (kind: Guide["kind"]) => void; guideEvent: (event: string) => void;
};

const Context = createContext<ContextValue | null>(null);
const storageKey = "northline-supply-demo-v6";

// Repair just the original, uneditable CC-117 fixture in an existing tab.
// Never reset the tab or replay the adjustment already posted by MV-260818.
function repairRecount(session: DemoState): DemoState {
  const seed = initialCounts.find(item => item.id === "CC-117")!;
  const stale = session.counts.find(item => item.id === seed.id && item.sku === seed.sku &&
    item.locationId === "A-A02-R02-L01" && item.status === "Recount" &&
    item.expected === 22 && item.counted === 18 && item.variance === -4);
  if (!stale) return session;
  const bucket = session.balances.find(row => row.locationId === seed.locationId && row.sku === seed.sku);
  if (!bucket) return session;
  const issue = initialExceptions.find(item => item.id === "EX-207")!;
  return {
    ...session,
    counts: session.counts.map(item => item === stale ? { ...seed, assignee: stale.assignee, expected: bucket.onHand } : item),
    exceptions: session.exceptions.map(item => item.id === issue.id && item.sku === seed.sku &&
      item.location === stale.locationId && item.status !== "Resolved"
      ? { ...item, relatedRecord: seed.id, location: seed.locationId,
          notes: item.notes === "Prior count differed by four boxes; recount required." ? issue.notes : item.notes }
      : item),
    shiftPassdowns: session.shiftPassdowns.map(item => item.id === "PASS-26008-A" &&
      item.nextAction === "Recount A-A02-R02-L01 before replenishment release."
      ? { ...item, nextAction: initialShiftPassdowns.find(entry => entry.id === item.id)!.nextAction } : item),
    audit: [{
      id: id("AUD"), at: now(), actor: "Demo system", area: "Cycle count", record: seed.id,
      action: "Corrected seeded recount location",
      detail: `${seed.sku}: ${stale.locationId} (expected ${stale.expected}, counted ${stale.counted}) → ${seed.locationId}, ${bucket.onHand} pcs on hand. No stock changed.`,
    }, ...session.audit],
  };
}

// Repair only the old, impossible seed pairing. A quantity submitted for the
// wrong part is evidence, not permission to change stock for a different part.
export function repairSeedCount(saved: DemoState) {
  const session = repairRecount(saved);
  const seed = initialCounts.find((item) => item.id === "CC-118")!;
  const stale = session.counts.find((item) => item.id === seed.id && item.locationId === seed.locationId &&
    item.sku === "NL-PKG-004" && item.expected === 2070 && item.status !== "Approved");
  if (!stale || session.balances.some((row) => row.locationId === stale.locationId && row.sku === stale.sku)) return session;
  const bucket = session.balances.find((row) => row.locationId === seed.locationId && row.sku === seed.sku);
  if (!bucket) return session;
  const repaired = { ...seed, expected: bucket.onHand, assignee: stale.assignee };
  return {
    ...session,
    counts: session.counts.map((item) => item === stale ? repaired : item),
    audit: [{
      id: id("AUD"), at: now(), actor: "Demo system", area: "Cycle count", record: seed.id,
      action: "Corrected seeded count assignment",
      detail: `${seed.locationId}: ${stale.sku} had no stock record (expected ${stale.expected}, counted ${stale.counted ?? "not submitted"}). Open for a fresh ${seed.sku} count. Inventory unchanged.`,
    }, ...session.audit],
  };
}

// A matched physical reading closes the investigation without authorizing a stock change.
// A correction still needs the normal approval and inventory-engine transaction.
function updateCountException(draft: DemoState, count: CycleCount, actor: string, note: string) {
  const at = now();
  const resolved = count.status === "Resolved" || count.status === "Approved";
  const issues = draft.exceptions.filter(item => item.type === "Cycle count variance" && item.status !== "Resolved" &&
    (item.relatedRecord === count.id || (!item.relatedRecord && item.notes.startsWith(count.id + ":"))));
  if (!issues.length && !resolved) {
    const issue: ExceptionItem = {
      id: id("EX"), type: "Cycle count variance", severity: "Low", status: "Open", owner: "Avery Moss",
      relatedRecord: count.id, sku: count.sku, location: count.locationId, notes: `${count.id}: ${note}`,
    };
    draft.exceptions.unshift(issue);
    issues.push(issue);
  }
  for (const issue of issues) {
    issue.relatedRecord = count.id;
    issue.history = [...(issue.history ?? []), { at, actor, action: count.status, note }];
    if (resolved) {
      issue.status = "Resolved";
      issue.resolvedAt = at;
      issue.resolution = note;
      issue.nextAction = undefined;
    } else {
      issue.severity = count.status === "Pending approval" ? "High" : "Low";
      issue.nextAction = count.status === "Pending approval" ? "Review the count variance for approval." : "Recount the physical stock.";
    }
  }
}

export function countReading(expected: number, qty: number): Pick<CycleCount, "expected" | "counted" | "variance" | "status"> {
  const variance = qty - expected;
  return { expected, counted: qty, variance, status: variance === 0 ? "Resolved" : Math.abs(variance) > 2 ? "Pending approval" : "Recount" };
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(() => clone(initialState));
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    // Session hydration is intentionally client-only; every browser tab owns an isolated demo copy.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { const raw = sessionStorage.getItem(storageKey); if (raw) { const parsed = JSON.parse(raw); if (parsed.schemaVersion === 6) setState(repairSeedCount(parsed)); } } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch {} }, [state, ready]);

  const actor = state.team.find((member) => member.id === state.actingMemberId) ?? state.team[0];
  const allowed = useCallback((area: string, action = "View") => actor.role === "Owner" || (actor.status === "Active" && (actor.permissions[area]?.includes(action) || actor.permissions.All?.includes(action))), [actor]);
  const canHandleMaterial = actor.status === "Active" && actor.role !== "Viewer";
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 4200); };
  const mutate = (fn: (draft: DemoState) => void, message?: string) => {
    setState((previous) => { const next = clone(previous); fn(next); try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch {} return next; });
    if (message) notify(message);
  };
  const audit = (draft: DemoState, area: string, action: string, record: string, detail: string, who = actor.name) =>
    draft.audit.unshift({ id: id("AUD"), at: now(), actor: who, area, action, record, detail });
  const commitEngine = (result: EngineResult, area: string, action: string, record: string, detail: string): ActionResult => {
    if (!result.ok || !result.model) { notify(result.message); return { ok: false, message: result.message }; }
    const next = result.model as DemoState; audit(next, area, action, record, detail); setState(next);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
    notify(result.message); return { ok: true, message: result.message, movementId: result.transactionId, lpId: result.lpId };
  };
  const available = (bucket: Balance) => availableQuantity(bucket);
  const balanceFor = (sku: string, location?: string) => state.balances.filter((bucket) => bucket.sku === sku && (!location || bucket.locationId === location));

  const addCart = (sku: string, qty: number) => {
    const product = state.products.find((item) => item.sku === sku);
    if (!product || product.status !== "Published") return notify("That product is not available in the public catalog.");
    mutate((draft) => { const line = draft.cart.find((item) => item.sku === sku); if (line) line.qty = Math.min(999, line.qty + qty); else draft.cart.push({ sku, qty: Math.max(1, qty) }); }, `${product.name} added to the wholesale order.`);
  };
  const removeCart = (sku: string) => mutate((draft) => { draft.cart = draft.cart.filter((item) => item.sku !== sku); }, "Product removed from the order.");
  const submitOrder = (contact: { name: string; email: string }) => {
    if (!state.cart.length) { notify("Add at least one product before submitting."); return ""; }
    if (!contact.name.trim() || !contact.email.includes("@")) { notify("Enter a contact name and a valid fictional email."); return ""; }
    const ref = `SO-26${140 + state.orders.length}`;
    mutate((draft) => {
      const lines = draft.cart.map((cartLine) => { const product = draft.products.find((item) => item.sku === cartLine.sku)!; return { sku: product.sku, name: product.name, qty: salesUnitsToPieces(product, cartLine.qty), unit: "pcs", price: product.price, reserved: 0, picked: 0, salesQty: cartLine.qty, salesUnit: product.unit }; });
      draft.orders.unshift({ id: ref, customerId: id("CUS"), customerName: contact.name, email: contact.email, createdAt: now(), status: "Quote requested", lines, total: Number(lines.reduce((sum, line) => sum + (line.salesQty ?? 0) * line.price, 0).toFixed(2)), tracking: [{ at: now(), label: "Quote request received" }] });
      draft.cart = []; audit(draft, "Customer orders", "Created wholesale quote request", ref, `${lines.length} lines · no payment collected`, "Demo visitor");
    }, `Quote request ${ref} is now visible in Operations.`);
    return ref;
  };

  const allocateOrder = (orderId: string): ActionResult => {
    if (!allowed("Operations", "Edit") && !allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot allocate orders." };
    const order = state.orders.find((item) => item.id === orderId);
    if (!order) return { ok: false, message: "Order not found." };
    if (order.allocationPosted) return { ok: false, message: "This order was already allocated. Duplicate allocation was prevented." };
    const shortage = order.lines.find((line) => state.balances.filter((bucket) => bucket.sku === line.sku).reduce((sum, bucket) => sum + available(bucket), 0) < line.qty);
    if (shortage) {
      mutate((draft) => { const target = draft.orders.find((item) => item.id === orderId)!; target.status = "Shortage"; draft.exceptions.unshift({ id: id("EX"), type: "Allocation shortage", severity: "High", status: "Open", owner: "Rina Patel", sku: shortage.sku, notes: `Insufficient available stock for ${orderId}.` }); audit(draft, "Orders", "Flagged allocation shortage", orderId, `Insufficient available stock for ${shortage.sku}`); }, "Allocation stopped: a shortage needs resolution.");
      return { ok: false, message: "Available stock is insufficient; a shortage exception was created." };
    }
    mutate((draft) => {
      const target = draft.orders.find((item) => item.id === orderId)!;
      for (const line of target.lines) { let remaining = line.qty; for (const bucket of draft.balances.filter((item) => item.sku === line.sku)) { const take = Math.min(remaining, availableQuantity(bucket)); bucket.reserved += take; line.reserved += take; remaining -= take; if (!remaining) break; } }
      target.status = "Allocated"; target.allocationPosted = true; target.tracking.push({ at: now(), label: "Stock allocated" });
      draft.tasks.unshift({ id: id("TSK"), type: "Pick order", title: `Pick ${orderId}`, status: "Open", priority: "High", assignee: "Nia Cole", due: "Today", related: orderId });
      audit(draft, "Orders", "Allocated customer order", orderId, "Reserved bucket stock and generated pick work"); if (draft.guide.active && draft.guide.kind === "fulfill" && draft.guide.step === 5) draft.guide.step = 6;
    }, `${orderId} allocated; a pick task was created.`);
    return { ok: true, message: "Allocated" };
  };

  const moveStock = (input: { sku: string; source: string; destination: string; qty: number; reason?: string; reference?: string }): ActionResult => {
    const result = postBucketTransfer(state, { sku: input.sku, source: input.source, destination: input.destination, quantity: input.qty, action: input.reason === "Putaway" ? "PUTAWAY" : "TRANSFER", actor: actor.name, reason: input.reason ?? "Bucket transfer", reference: input.reference ?? "Manual transfer", token: id("BUCKET"), authorized: canHandleMaterial });
    return commitEngine(result, "Inventory", `Posted ${input.reason ?? "bucket transfer"}`, result.transactionId ?? input.sku, `${input.qty} ${input.sku}: ${input.source} → ${input.destination}`);
  };
  const moveLicensePlate = (input: { lpId: string; destination: string; token: string }): ActionResult => {
    const lp = state.licensePlates.find((item) => item.id === input.lpId);
    const result = fullLicensePlateMove(state, { ...input, actor: actor.name, reason: "Two-scan full LP move", reference: "Warehouse Floor", authorized: canHandleMaterial });
    const committed = commitEngine(result, "Inventory", "Posted full LP move", input.lpId, `${lp?.currentQty ?? 0} ${lp?.sku ?? ""}: ${lp?.locationId ?? "?"} → ${input.destination}`);
    if (committed.ok) mutate((draft) => { if (draft.guide.active && draft.guide.kind === "move") draft.guide.step = 5; });
    return committed;
  };
  const bulkMoveLicensePlates = (input: { lpIds: string[]; destination: string; token: string }): ActionResult => {
    const result = bulkLicensePlateMove(state, { ...input, actor: actor.name, reason: "Bulk LP move", reference: "Warehouse Floor", authorized: canHandleMaterial });
    return commitEngine(result, "Inventory", "Posted bulk LP move", input.lpIds.join(", "), `${input.lpIds.length} LPs → ${input.destination}`);
  };
  const partialMoveLicensePlate = (input: { lpId: string; quantity: number; destination: string; token: string; reason: string }) => commitEngine(partialLicensePlateMove(state, { ...input, actor: actor.name, reference: "Warehouse Floor partial move", authorized: canHandleMaterial }), "Inventory", "Posted partial LP move", input.lpId, `${input.quantity} pcs moved to ${input.destination}; child LP created`);
  const createLP = (input: { source: string; sku: string; quantity: number; packaging: LicensePlate["packaging"]; reason: string; token: string }) => commitEngine(createLicensePlate(state, { ...input, actor: actor.name, reference: "Existing bucket stock", authorized: canHandleMaterial }), "Inventory", "Created license plate", input.sku, `${input.quantity} at ${input.source}; authoritative bucket quantity unchanged`);
  const holdLP = (lpId: string, hold: boolean, reason: string, token: string) => commitEngine(setLicensePlateHold(state, { lpId, hold, reason, token, actor: actor.name, reference: "LP exception control", authorized: allowed("Inventory", "Adjust") }), "Inventory", hold ? "Placed LP on hold" : "Released LP hold", lpId, reason);
  const adjustBucket = (sku: string, locationId: string, delta: number, reason: string, token: string) => commitEngine(adjustInventory(state, { sku, locationId, delta, reason, token, actor: actor.name, reference: "Supervisor adjustment", authorized: allowed("Inventory", "Adjust") }), "Inventory", "Posted authorized adjustment", `${sku}@${locationId}`, `${delta > 0 ? "+" : ""}${delta} · ${reason}`);
  const setPhysicalBucket = (sku: string, locationId: string, actualQuantity: number, reason: string, token: string): ActionResult => {
    const before = state.balances.find((item) => item.sku === sku && item.locationId === locationId)?.onHand;
    const result = setPhysicalInventory(state, { sku, locationId, actualQuantity, reason, token, actor: actor.name, reference: "Warehouse physical adjustment", authorized: allowed("Inventory", "Adjust") });
    if (!result.ok || !result.model) { notify(result.message); return { ok: false, message: result.message }; }
    const draft = result.model as DemoState;
    const location = draft.locations.find((item) => item.id === locationId);
    const available = availableQuantity(draft.balances.find((item) => item.sku === sku && item.locationId === locationId)!);
    if (location?.purpose === "Dedicated" && location.assignedSku === sku) {
      const active = draft.replenishmentOrders.filter((item) => !["Completed", "Cancelled"].includes(item.status) && item.sku === sku && item.destinationLocation === locationId);
      if (available <= location.operationalMin && !active.length) {
        const source = draft.balances.find((item) => item.sku === sku && item.locationId !== locationId && availableQuantity(item) > 0);
        if (source) draft.replenishmentOrders.unshift({ id: id("RO"), kind: "Standard", status: "Open", sku, sourceLocation: source.locationId, destinationLocation: locationId, requestedQty: Math.min(location.maxQuantity - available, availableQuantity(source)), pickedQty: 0, droppedQty: 0, routeId: location.route, priority: "High", createdAt: now(), dueAt: "Today", requestedBy: "Min/Max engine", assignedTo: "Unassigned", reason: `Physical adjustment left ${available} pcs at or below min ${location.operationalMin}` });
      } else if (available > location.maxQuantity) {
        for (const order of active.filter((item) => item.pickedQty === 0)) { order.status = "Cancelled"; order.cancelledBy = "Min/Max engine"; order.cancelledAt = now(); order.cancellationReason = "Physical stock is above the configured maximum"; }
      }
    }
    audit(draft, "Inventory", "Posted physical quantity", `${sku}@${locationId}`, `${before} → ${actualQuantity} pcs · ${reason}`);
    setState(draft); notify(result.message); return { ok: true, message: result.message, movementId: result.transactionId };
  };
  const loadTrailer = (lpId: string, trailerId: string, token: string) => commitEngine(loadTrailerEngine(state, { lpId, trailerId, token, actor: actor.name, reason: "Interwarehouse load", reference: trailerId, authorized: canHandleMaterial }), "Interwarehouse", "Loaded LP to trailer", trailerId, lpId);
  const dispatchTrailer = (trailerId: string, token: string) => commitEngine(dispatchTrailerEngine(state, { trailerId, token, actor: actor.name, reason: "Interwarehouse dispatch", reference: trailerId, authorized: allowed("Operations", "Dispatch") }), "Interwarehouse", "Dispatched trailer", trailerId, "LP custody changed to in transit; destination inventory unchanged");
  const receiveTrailer = (trailerId: string, lpIds: string[], destination: string, token: string) => commitEngine(receiveTrailerEngine(state, { trailerId, lpIds, destination, token, actor: actor.name, reason: "Partial trailer receipt", reference: trailerId, authorized: allowed("Receiving", "Edit") || allowed("Inventory", "Edit") }), "Interwarehouse", "Received selected trailer LPs", trailerId, `${lpIds.join(", ")} → ${destination}`);
  const moveTrailer = (trailerId: string, destination: string, token: string): ActionResult => {
    const trailer = state.trailers.find((item) => item.id === trailerId);
    const source = trailer?.yardLocationId ?? "Unknown";
    const result = moveTrailerEngine(state, { trailerId, destination, token, actor: actor.name, reason: "Warehouse Floor trailer relocation", reference: trailerId, authorized: canHandleMaterial });
    return commitEngine(result, "Dock operations", "Moved trailer", trailerId, `${source} → ${destination} · manifest custody preserved · ${actor.name}`);
  };
  const checkInTrailer = (trailerId: string, dockId: string): ActionResult => {
    if (!allowed("Receiving", "Edit") && !allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot check in trailers." };
    const trailer = state.trailers.find((item) => item.id === trailerId); const dock = state.docks.find((item) => item.id === dockId);
    if (!trailer || !dock) return { ok: false, message: "Choose a valid trailer and dock." };
    if (trailer.dockId) return { ok: false, message: `${trailer.label} is already checked into ${trailer.dockId}.` };
    if (dock.status !== "Available") return { ok: false, message: `${dock.label} is occupied.` };
    mutate((draft) => { const target = draft.trailers.find((item) => item.id === trailerId)!; const bay = draft.docks.find((item) => item.id === dockId)!; const at = now(); const source = target.yardLocationId; target.status = "At dock"; target.dockId = dockId; target.yardLocationId = dockId; target.arrivedAt = at; target.checkedInBy = actor.name; target.history.unshift({ at, actor: actor.name, action: "CHECK_IN", source, destination: dockId, status: "At dock", note: `${target.lpIds.length - target.receivedLpIds.length} manifest LPs remained attached at check-in.` }); bay.status = "Occupied"; bay.trailerId = trailerId; bay.lastChangedAt = at; audit(draft, "Dock operations", "Checked trailer into dock", trailerId, `${dockId} · ${actor.name} · LP manifest remains trailer-attached`); }, `${trailer.label} checked into ${dock.label}.`);
    return { ok: true, message: "Trailer checked in. Manifest inventory remains on the trailer." };
  };
  const releaseTrailer = (trailerId: string, nextDestination: string): ActionResult => {
    if (!allowed("Operations", "Dispatch")) return { ok: false, message: "Trailer release requires dispatch permission." };
    const trailer = state.trailers.find((item) => item.id === trailerId); if (!trailer?.dockId) return { ok: false, message: "This trailer is not occupying a dock." };
    let next = clone(state); const loaded = next.licensePlates.some((lp) => trailer.lpIds.includes(lp.id) && lp.status === "Loaded");
    if (loaded) { const dispatched = dispatchTrailerEngine(next, { trailerId, token: `dock-release:${trailerId}:${next.movements.length}`, actor: actor.name, reason: "Dock release", reference: trailerId, authorized: true }); if (!dispatched.ok || !dispatched.model) return { ok: false, message: dispatched.message }; next = dispatched.model as DemoState; }
    const target = next.trailers.find((item) => item.id === trailerId)!; const sourceDock = target.dockId!; const dock = next.docks.find((item) => item.id === sourceDock); const at = now(); const dwellSeconds = target.arrivedAt ? Math.max(0, Math.round((new Date(at).getTime() - new Date(target.arrivedAt).getTime()) / 1000)) : 0; if (dock) { dock.status = "Available"; delete dock.trailerId; dock.lastChangedAt = at; } target.status = "In transit"; target.releasedAt = at; target.releasedBy = actor.name; target.nextDestination = nextDestination; target.yardLocationId = `IN-TRANSIT:${nextDestination}`; target.lastDwellSeconds = dwellSeconds; target.history.unshift({ at, actor: actor.name, action: "RELEASE", source: sourceDock, destination: nextDestination, status: "In transit", dwellSeconds, note: `${target.lpIds.length - target.receivedLpIds.length} remaining manifest LPs departed in trailer custody.` }); target.dockId = undefined; audit(next, "Dock operations", "Released trailer", trailerId, `${sourceDock} → ${nextDestination} · dwell ${dwellSeconds}s · remaining manifest stayed attached`); setState(next); notify(`${trailer.label} released; the dock is available.`);
    return { ok: true, message: "Trailer released." };
  };

  const receivePO = (input: ReceiptInput): ActionResult => {
    if (!allowed("Receiving", "Edit") && !allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot post receipts." };
    const po = state.purchaseOrders.find((item) => item.id === input.poId);
    if (!po) return { ok: false, message: "Purchase order not found." };
    if (po.postedReceipts.includes(input.token)) return { ok: false, message: "This receipt was already posted." };
    if (!input.lines.some((line) => line.qty > 0)) return { ok: false, message: "Enter at least one received quantity." };
    let next = clone(state) as InventoryModel; const generated: { sku: string; qty: number; lpId?: string }[] = [];
    for (const row of input.lines) {
      const poLine = po.lines.find((line) => line.sku === row.sku);
      if (!poLine || row.qty < 0 || poLine.received + row.qty > poLine.expected || row.damaged < 0 || row.damaged > row.qty) return { ok: false, message: `Invalid received quantities for ${row.sku}.` };
      const good = row.qty - row.damaged;
      if (good > 0) {
        const received = receiveExternal(next, { sku: row.sku, destination: "A-RECV-01", quantity: good, actor: actor.name, reason: "Confirmed PO receipt", reference: input.poId, token: `${input.token}:${row.sku}:good`, authorized: true });
        if (!received.ok || !received.model) return { ok: false, message: received.message }; next = received.model;
        const product = state.products.find((item) => item.sku === row.sku)!;
        const plated = createLicensePlate(next, { source: "A-RECV-01", sku: row.sku, quantity: good, packaging: product.unit, sourceShipment: input.poId, actor: actor.name, reason: "Inbound handling unit", reference: input.poId, token: `${input.token}:${row.sku}:lp`, authorized: true });
        if (!plated.ok || !plated.model) return { ok: false, message: plated.message }; next = plated.model; generated.push({ sku: row.sku, qty: good, lpId: plated.lpId });
      }
      if (row.damaged > 0) {
        const damaged = receiveExternal(next, { sku: row.sku, destination: "A-HOLD-01", quantity: row.damaged, heldQuantity: row.damaged, actor: actor.name, reason: "Damaged receipt to quality hold", reference: input.poId, token: `${input.token}:${row.sku}:damage`, authorized: true });
        if (!damaged.ok || !damaged.model) return { ok: false, message: damaged.message }; next = damaged.model;
      }
    }
    const draft = next as DemoState; const target = draft.purchaseOrders.find((item) => item.id === input.poId)!;
    for (const row of input.lines) { const line = target.lines.find((item) => item.sku === row.sku)!; line.received += row.qty; line.damaged += row.damaged; if (row.damaged) draft.exceptions.unshift({ id: id("EX"), type: "Receiving damage", severity: "High", status: "Open", owner: "Maya Chen", sku: row.sku, location: "A-HOLD-01", notes: `${row.damaged} damaged on ${target.id}.` }); }
    for (const item of generated) draft.tasks.unshift({ id: id("TSK"), type: "Putaway", title: `Put away ${item.lpId}`, status: "Open", priority: "Normal", assignee: "Jorge Ruiz", due: "Today", related: target.id, sku: item.sku, source: "A-RECV-01", destination: "A-BULK-01", qty: item.qty, lpId: item.lpId });
    target.postedReceipts.push(input.token); target.status = target.lines.every((line) => line.received >= line.expected) ? "Received" : "Part received";
    audit(draft, "Receiving", "Posted confirmed receipt", target.id, "Bucket inventory increased, LPs created, damage held, and putaway work generated");
    if (draft.guide.active && draft.guide.kind === "fulfill" && draft.guide.step === 1) draft.guide.step = 2;
    setState(draft); notify(`${input.poId} receipt posted; ${generated.length} putaway LP${generated.length === 1 ? "" : "s"} created.`); return { ok: true, message: "Receipt posted" };
  };

  const completePutaway = (taskId: string, destination: string): ActionResult => {
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task?.sku || !task.source || !task.qty) return { ok: false, message: "Putaway task is incomplete." };
    const result = task.lpId ? moveLicensePlate({ lpId: task.lpId, destination, token: `putaway:${task.id}` }) : moveStock({ sku: task.sku, source: task.source, destination, qty: task.qty, reason: "Putaway", reference: task.id });
    if (result.ok) mutate((draft) => { const target = draft.tasks.find((item) => item.id === taskId)!; target.status = "Complete"; target.destination = destination; target.completedAt = now(); if (draft.guide.active && draft.guide.kind === "fulfill" && draft.guide.step === 3) draft.guide.step = 4; }, "Putaway complete; network inventory quantity was preserved.");
    return result;
  };
  const pickLine = (orderId: string, sku: string, location: string, qty: number): ActionResult => {
    if (!allowed("Fulfillment", "Edit") && !allowed("Operations", "Edit")) return { ok: false, message: "This role cannot confirm picks." };
    const order = state.orders.find((item) => item.id === orderId); const line = order?.lines.find((item) => item.sku === sku); const bucket = state.balances.find((item) => item.sku === sku && item.locationId === location);
    if (!order || !line || !bucket) return { ok: false, message: "Order line or scanned stock location was not recognized." };
    const remaining = line.qty - line.picked; if (qty <= 0 || qty > remaining) return { ok: false, message: `Pick between 1 and ${remaining}. Over-picking is blocked.` };
    if (bucket.onHand < qty || bucket.reserved < qty) return { ok: false, message: "The scanned location does not have enough reserved physical stock." };
    const posted = postBucketTransfer(state, { sku, source: location, destination: "A-PACK-01", quantity: qty, action: "PICK", allowReserved: true, actor: actor.name, reason: "Customer order pick", reference: orderId, token: `pick:${orderId}:${sku}:${line.picked + qty}`, authorized: true });
    if (!posted.ok || !posted.model) return { ok: false, message: posted.message };
    const draft = posted.model as DemoState; const targetOrder = draft.orders.find((item) => item.id === orderId)!; const targetLine = targetOrder.lines.find((item) => item.sku === sku)!;
    targetLine.reserved = Math.max(0, targetLine.reserved - qty); targetLine.picked += qty; targetOrder.status = targetOrder.lines.every((item) => item.picked === item.qty) ? "Picked" : "Picking"; targetOrder.tracking.push({ at: now(), label: `Picked ${qty} ${sku}` });
    audit(draft, "Fulfillment", "Confirmed pick", orderId, `${qty} ${sku} from ${location} to A-PACK-01`); if (draft.guide.active && draft.guide.kind === "fulfill" && draft.guide.step === 6) draft.guide.step = 7;
    setState(draft); notify(`Picked ${qty} ${sku}.`); return { ok: true, message: "Pick recorded", movementId: posted.transactionId };
  };

  const markPacked = (orderId: string) => {
    const order = state.orders.find((item) => item.id === orderId); if (!order || order.status !== "Picked") return notify("All lines must be picked before packing.");
    if (!allowed("Fulfillment", "Edit") && !allowed("Operations", "Edit")) return notify("This role cannot pack orders.");
    mutate((draft) => { const target = draft.orders.find((item) => item.id === orderId)!; target.status = "Ready for dispatch"; target.packageId = `CTN-${Date.now().toString().slice(-6)}`; target.tracking.push({ at: now(), label: "Packed and ready for dispatch" }); audit(draft, "Fulfillment", "Packed customer order", orderId, `Assigned ${target.packageId}`); if (draft.guide.active && draft.guide.kind === "fulfill" && draft.guide.step === 7) draft.guide.step = 8; }, `${orderId} packed and staged for dispatch.`);
  };
  const dispatch = (orderId: string) => {
    if (!allowed("Operations", "Dispatch")) return notify("Dispatch override requires manager or owner access."); const order = state.orders.find((item) => item.id === orderId); if (!order || order.status !== "Ready for dispatch") return notify("Order is not ready for dispatch.");
    mutate((draft) => { const target = draft.orders.find((item) => item.id === orderId)!; target.status = "Dispatched"; target.tracking.push({ at: now(), label: "Dispatched from NORTHLINE (simulated)" }); audit(draft, "Fulfillment", "Confirmed simulated dispatch", orderId, "Customer tracking updated; no real carrier record created"); if (draft.guide.active && draft.guide.kind === "fulfill") { draft.guide.step = 10; draft.guide.complete = true; } }, `${orderId} dispatched in this demonstration.`);
  };
  const submitCount = (countId: string, qty: number) => {
    const reject = (message: string) => { notify(message); return false; };
    if (!allowed("Inventory", "Edit")) return reject("This role cannot submit counts.");
    if (!Number.isSafeInteger(qty) || qty < 0) return reject("Enter a whole number of pieces, including zero.");
    const count = state.counts.find(item => item.id === countId);
    if (!count || (count.status !== "Open" && count.status !== "Recount")) return reject("This count is not awaiting a reading.");
    const bucket = state.balances.find(item => item.sku === count.sku && item.locationId === count.locationId);
    if (!bucket) return reject("The counted bucket no longer exists.");
    const reading = countReading(bucket.onHand, qty);
    const detail = `Expected ${reading.expected}, counted ${qty}, variance ${reading.variance}. Inventory unchanged.`;
    mutate(draft => {
      const target = draft.counts.find(item => item.id === countId)!;
      Object.assign(target, reading);
      updateCountException(draft, target, actor.name, detail);
      audit(draft, "Cycle count", count.status === "Recount" ? "Submitted physical recount" : "Submitted physical count", countId, detail);
    }, reading.status === "Resolved" ? "Count matched. No inventory adjustment needed." : "Count recorded. Inventory was not overwritten.");
    return true;
  };
  const approveCount = (countId: string) => {
    if (!allowed("Inventory", "Approve counts")) return notify("Count approval requires Inventory Controller or Owner access."); const count = state.counts.find((item) => item.id === countId); if (!count || count.counted === undefined || count.status !== "Pending approval") return notify("This count is not awaiting approval."); const bucket = state.balances.find((item) => item.sku === count.sku && item.locationId === count.locationId); if (!bucket) return notify("The counted bucket no longer exists.");
    const result = adjustInventory(state, { sku: count.sku, locationId: count.locationId, delta: count.counted - bucket.onHand, actor: actor.name, reason: "Approved cycle-count variance", reference: count.id, token: `count:${count.id}:approval`, authorized: true }); if (!result.ok || !result.model) return notify(result.message);
    const draft = result.model as DemoState;
    const approved = draft.counts.find(item => item.id === countId)!;
    approved.status = "Approved";
    updateCountException(draft, approved, actor.name, `Approved correction from ${bucket.onHand} to ${count.counted} pcs.`);
    audit(draft, "Cycle count", "Approved inventory correction", count.id, `${bucket.onHand} → ${count.counted}`);
    setState(draft);
    notify("Variance approved and append-only adjustment posted.");
  };
  const resolveException = (exceptionId: string, note: string) => { if (!allowed("Operations", "Edit") && !allowed("Inventory", "Edit")) return notify("This role cannot resolve exceptions."); if (!note.trim()) return notify("Add a resolution note before closing this exception."); mutate((draft) => { const exception = draft.exceptions.find((item) => item.id === exceptionId)!; exception.status = "Resolved"; exception.resolution = note; exception.history = [...(exception.history ?? []), { at: now(), actor: actor.name, action: "Resolved", note }]; audit(draft, "Exceptions", "Resolved operational exception", exceptionId, note); }, "Exception resolved with an audit note."); };

  const createReplenishmentOrder = (input: { kind: "Standard" | "Hot Call"; sku: string; source: string; destination: string; qty: number; routeId: string; reason: string }): ActionResult => {
    if (!allowed("Operations", "Edit") && !allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot create replenishment orders." };
    const product = state.products.find((item) => item.sku === input.sku); const source = state.balances.find((item) => item.sku === input.sku && item.locationId === input.source); const destination = state.locations.find((item) => item.id === input.destination); const route = state.routes.find((item) => item.id === input.routeId && item.status === "Active");
    if (!product || !source || !destination?.active || !route) return { ok: false, message: "Choose a valid SKU, source, destination, and active route." };
    if (!Number.isFinite(input.qty) || input.qty <= 0) return { ok: false, message: "Requested quantity must be greater than zero." };
    if (availableQuantity(source) < input.qty) return { ok: false, message: `Only ${availableQuantity(source)} pieces are available at ${input.source}.` };
    if (input.kind === "Standard" && state.replenishmentOrders.some((item) => !["Completed", "Cancelled"].includes(item.status) && item.sku === input.sku && item.destinationLocation === input.destination)) return { ok: false, message: "An active standard RO already covers this SKU and destination." };
    const ref = `RO-${String(26020 + state.replenishmentOrders.length)}`;
    mutate((draft) => {
      draft.replenishmentOrders.unshift({ id: ref, kind: input.kind, status: "Open", sku: input.sku, sourceLocation: input.source, destinationLocation: input.destination, requestedQty: input.qty, pickedQty: 0, droppedQty: 0, routeId: input.routeId, priority: input.kind === "Hot Call" ? "Critical" : "Normal", createdAt: now(), dueAt: input.kind === "Hot Call" ? "Next route" : "Today", requestedBy: actor.name, assignedTo: "Unassigned", reason: input.reason });
      draft.tasks.unshift({ id: id("TSK"), type: input.kind === "Hot Call" ? "Hot Call" : "Replenish", title: `${input.kind}: ${input.sku} to ${input.destination}`, status: "Open", priority: input.kind === "Hot Call" ? "Critical" : "Normal", assignee: "Unassigned", due: input.kind === "Hot Call" ? "ASAP" : "Today", related: ref, sku: input.sku, source: input.source, destination: input.destination, qty: input.qty });
      audit(draft, "Replenishment", `Created ${input.kind} RO`, ref, `${input.qty} pcs ${input.sku}: ${input.source} → ${input.destination} on ${input.routeId}`);
    }, `${input.kind} ${ref} created and added to the route queue.`);
    return { ok: true, message: `${ref} created.` };
  };

  const assignReplenishmentOrder = (roId: string, assignee: string): ActionResult => {
    if (!allowed("Operations", "Edit")) return { ok: false, message: "Route assignment requires operations edit access." };
    const ro = state.replenishmentOrders.find((item) => item.id === roId); if (!ro || ["Completed", "Cancelled"].includes(ro.status)) return { ok: false, message: "That RO is no longer assignable." };
    mutate((draft) => { const target = draft.replenishmentOrders.find((item) => item.id === roId)!; target.assignedTo = assignee; target.status = "Assigned"; const task = draft.tasks.find((item) => item.related === roId); if (task) { task.assignee = assignee; task.status = "Open"; } audit(draft, "Replenishment", "Assigned route order", roId, `${assignee} · ${target.routeId}`); }, `${roId} assigned to ${assignee}.`);
    return { ok: true, message: `${roId} assigned.` };
  };

  const pickReplenishmentOrder = (roId: string, sourceScan: string, skuScan: string, qty: number): ActionResult => {
    if (!allowed("Fulfillment", "Edit") && !allowed("Inventory", "Edit") && !allowed("Operations", "Edit")) return { ok: false, message: "This role cannot pick route material." };
    const ro = state.replenishmentOrders.find((item) => item.id === roId); if (!ro || ["Completed", "Cancelled"].includes(ro.status)) return { ok: false, message: "That replenishment order is not available to pick." };
    if (sourceScan !== ro.sourceLocation) return { ok: false, message: `Source mismatch. Scan ${ro.sourceLocation}.` }; if (skuScan !== ro.sku) return { ok: false, message: `Item mismatch. Scan ${ro.sku}.` };
    const remaining = ro.requestedQty - ro.pickedQty; if (qty <= 0 || qty > remaining) return { ok: false, message: `Pick between 1 and ${remaining}.` };
    const route = state.routes.find((item) => item.id === ro.routeId)!;
    const result = routePickEngine(state, { sku: ro.sku, source: ro.sourceLocation, custodyLocation: route.custodyLocation, quantity: qty, actor: actor.name, reason: `${ro.kind} route pick`, reference: ro.id, token: `ro-pick:${ro.id}:${ro.pickedQty + qty}`, authorized: true });
    if (!result.ok || !result.model) { notify(result.message); return { ok: false, message: result.message }; }
    const draft = result.model as DemoState; const target = draft.replenishmentOrders.find((item) => item.id === roId)!; target.pickedQty += qty; target.status = "In custody"; target.pickedBy = actor.name; target.pickedAt = now(); target.assignedTo = actor.name; const task = draft.tasks.find((item) => item.related === roId); if (task) { task.status = "In progress"; task.assignee = actor.name; } audit(draft, "Replenishment", "Route pick confirmed", roId, `${qty} pcs ${ro.sku} from ${sourceScan} into ${route.custodyLocation} · picked by ${actor.name}`); setState(draft); notify(`${qty} pcs ${ro.sku} picked into route custody.`); return { ok: true, message: "Route pick posted.", movementId: result.transactionId };
  };

  const dropReplenishmentOrder = (roId: string, destinationScan: string, qty: number): ActionResult => {
    if (!allowed("Fulfillment", "Edit") && !allowed("Inventory", "Edit") && !allowed("Operations", "Edit")) return { ok: false, message: "This role cannot drop route material." };
    const ro = state.replenishmentOrders.find((item) => item.id === roId); if (!ro || ["Completed", "Cancelled"].includes(ro.status)) return { ok: false, message: "That replenishment order is not available to drop." };
    if (destinationScan !== ro.destinationLocation) return { ok: false, message: `Destination mismatch. Scan ${ro.destinationLocation}.` };
    const remaining = ro.pickedQty - ro.droppedQty; if (qty <= 0 || qty > remaining) return { ok: false, message: `Drop between 1 and ${remaining} currently in custody.` };
    const route = state.routes.find((item) => item.id === ro.routeId)!; const override = !!ro.authorizedOverride;
    const result = routeDropEngine(state, { sku: ro.sku, custodyLocation: route.custodyLocation, destination: ro.destinationLocation, quantity: qty, actor: actor.name, reason: override ? `Authorized override: ${ro.authorizedOverride!.reason}` : `${ro.kind} route drop`, reference: ro.id, token: `ro-drop:${ro.id}:${ro.droppedQty + qty}`, authorized: true, overrideCompatibility: override });
    if (!result.ok || !result.model) {
      mutate((draft) => { const target = draft.replenishmentOrders.find((item) => item.id === roId); if (target) target.status = "Blocked"; if (!draft.exceptions.some((item) => item.relatedRecord === roId && item.status !== "Resolved")) draft.exceptions.unshift({ id: id("EX"), type: "Route drop blocked", severity: "High", status: "Open", owner: "Rina Patel", sku: ro.sku, location: ro.destinationLocation, relatedRecord: roId, nextAction: "Verify destination or authorize a documented compatibility override", notes: result.message, history: [{ at: now(), actor: actor.name, action: "Drop blocked", note: result.message }] }); audit(draft, "Replenishment", "Blocked route drop", roId, result.message); }, result.message); return { ok: false, message: result.message };
    }
    const draft = result.model as DemoState; const target = draft.replenishmentOrders.find((item) => item.id === roId)!; target.droppedQty += qty; target.droppedBy = actor.name; target.droppedAt = now(); const custodyRemaining = target.pickedQty - target.droppedQty; target.status = target.droppedQty === target.requestedQty ? "Completed" : custodyRemaining > 0 ? "In custody" : target.assignedTo === "Unassigned" ? "Open" : "Assigned"; if (target.status === "Completed") target.completedAt = now(); const task = draft.tasks.find((item) => item.related === roId); if (task && target.status === "Completed") { task.status = "Complete"; task.completedAt = now(); } else if (task) task.status = target.status === "Open" ? "Open" : "In progress"; const linked = draft.exceptions.find((item) => item.relatedRecord === roId && item.status !== "Resolved"); if (linked) { linked.status = "Resolved"; linked.resolution = override ? "Authorized override used for confirmed route drop." : "Destination corrected and route drop confirmed."; linked.history = [...(linked.history ?? []), { at: now(), actor: actor.name, action: "Resolved by drop", note: linked.resolution }]; } audit(draft, "Replenishment", override ? "Completed authorized route drop" : "Route drop confirmed", roId, `${qty} pcs ${ro.sku} from ${route.custodyLocation} to ${ro.destinationLocation} · dropped by ${actor.name}`); setState(draft); notify(`${qty} pcs ${ro.sku} dropped at ${ro.destinationLocation}.`); return { ok: true, message: "Route drop posted.", movementId: result.transactionId };
  };

  const cancelReplenishmentOrder = (roId: string, reason: string): ActionResult => {
    if (!allowed("Operations", "Edit") && !allowed("Inventory", "Edit") && !allowed("Fulfillment", "Edit")) return { ok: false, message: "This role cannot cancel route work." }; if (!reason.trim()) return { ok: false, message: "Choose a reason before cancelling." };
    const ro = state.replenishmentOrders.find((item) => item.id === roId); if (!ro || ["Completed", "Cancelled"].includes(ro.status)) return { ok: false, message: "That RO cannot be cancelled." };
    const custodyQty = ro.pickedQty - ro.droppedQty; let next = clone(state) as DemoState;
    if (custodyQty > 0) { if (!allowed("Inventory", "Adjust")) return { ok: false, message: "Material is already in route custody. A manager or inventory controller must return and cancel it." }; const route = state.routes.find((item) => item.id === ro.routeId)!; const returned = routeReturnEngine(state, { sku: ro.sku, custodyLocation: route.custodyLocation, destination: ro.sourceLocation, quantity: custodyQty, actor: actor.name, reason: `Cancelled RO return: ${reason}`, reference: ro.id, token: `ro-return:${ro.id}:${custodyQty}`, authorized: true }); if (!returned.ok || !returned.model) return { ok: false, message: returned.message }; next = returned.model as DemoState; }
    const target = next.replenishmentOrders.find((item) => item.id === roId)!; target.status = "Cancelled"; target.cancelledBy = actor.name; target.cancelledAt = now(); target.cancellationReason = reason; const task = next.tasks.find((item) => item.related === roId); if (task) task.status = "Complete"; next.exceptions.unshift({ id: id("EX"), type: custodyQty ? "Picked route cancellation" : "Route order cancellation", severity: custodyQty ? "High" : "Medium", status: custodyQty ? "Investigating" : "Resolved", owner: actor.name, sku: ro.sku, location: custodyQty ? next.routes.find((item) => item.id === ro.routeId)?.custodyLocation : ro.sourceLocation, relatedRecord: roId, nextAction: custodyQty ? "Verify the authorized return and close the exception" : "No further action required", notes: reason, resolution: custodyQty ? undefined : "Cancelled before material left source", history: [{ at: now(), actor: actor.name, action: "Cancelled route order", note: reason }] }); audit(next, "Replenishment", custodyQty ? "Cancelled RO and returned custody" : "Cancelled unpicked RO", roId, `${reason}${custodyQty ? ` · ${custodyQty} pcs returned to ${ro.sourceLocation}` : ""}`); setState(next); notify(`${roId} cancelled${custodyQty ? " and custody returned" : ""}.`); return { ok: true, message: `${roId} cancelled.` };
  };

  const authorizeReplenishmentOverride = (roId: string, reason: string): ActionResult => {
    if (!allowed("Inventory", "Adjust") || !allowed("Operations", "Edit")) return { ok: false, message: "A manager, inventory controller, or owner must authorize this override." }; if (!reason.trim()) return { ok: false, message: "Document the reason for the override." };
    const ro = state.replenishmentOrders.find((item) => item.id === roId); if (!ro || ro.status !== "Blocked") return { ok: false, message: "Only a blocked RO can receive an override." };
    mutate((draft) => { const target = draft.replenishmentOrders.find((item) => item.id === roId)!; target.authorizedOverride = { by: actor.name, at: now(), reason }; target.status = "In custody"; const exception = draft.exceptions.find((item) => item.relatedRecord === roId && item.status !== "Resolved"); if (exception) { exception.status = "Investigating"; exception.nextAction = "Worker must rescan the exact destination and confirm the authorized drop"; exception.history = [...(exception.history ?? []), { at: now(), actor: actor.name, action: "Override authorized", note: reason }]; } audit(draft, "Inventory control", "Authorized route compatibility override", roId, `${reason} · exact destination scan still required`); }, `${roId} override authorized. The worker must rescan and complete the drop.`); return { ok: true, message: "Override authorized." };
  };

  const updateException = (exceptionId: string, patch: { status?: ExceptionItem["status"]; owner?: string; note?: string }): ActionResult => {
    if (!allowed("Operations", "Edit") && !allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot manage exceptions." };
    const exception = state.exceptions.find((item) => item.id === exceptionId); if (!exception) return { ok: false, message: "Exception not found." };
    mutate((draft) => { const target = draft.exceptions.find((item) => item.id === exceptionId)!; if (patch.status) target.status = patch.status; if (patch.owner) target.owner = patch.owner; if (patch.note?.trim()) { target.history = [...(target.history ?? []), { at: now(), actor: actor.name, action: patch.status ? `Status → ${patch.status}` : "Supervisor note", note: patch.note }]; if (patch.status === "Resolved") target.resolution = patch.note; } audit(draft, "Exceptions", "Updated operational exception", exceptionId, `${patch.status ?? target.status} · ${patch.owner ?? target.owner} · ${patch.note ?? "No note"}`); }, "Exception updated with audit history."); return { ok: true, message: "Exception updated." };
  };
  const updateShipmentEta = (shipmentId: string, eta: string, reason: string): ActionResult => {
    if (!allowed("Operations", "Edit")) return { ok: false, message: "Shipment ETA changes require supervisor operations access." };
    const shipment = state.supplierShipments.find((item) => item.id === shipmentId);
    if (!shipment || ["Received", "Cancelled"].includes(shipment.status)) return { ok: false, message: "That shipment can no longer be rescheduled." };
    const parsed = new Date(eta); if (!eta || Number.isNaN(parsed.getTime())) return { ok: false, message: "Enter a valid estimated arrival." };
    if (!reason.trim()) return { ok: false, message: "Document why the ETA changed." };
    mutate((draft) => { const target = draft.supplierShipments.find((item) => item.id === shipmentId)!; const previous = target.eta; target.eta = parsed.toISOString(); target.status = new Date(target.eta) > new Date(previous) ? "Delayed" : target.status; target.updatedAt = now(); target.updatedBy = actor.name; target.events.unshift({ at: now(), actor: actor.name, status: target.status, note: reason, previousEta: previous, nextEta: target.eta }); audit(draft, "Supplier shipments", "Updated supplier ETA", shipmentId, `${previous} → ${target.eta} · ${reason}`); }, `${shipmentId} ETA updated; material risks recalculated.`);
    return { ok: true, message: "ETA updated." };
  };
  const receiveSupplierShipment = (shipmentId: string, sku: string, quantity: number): ActionResult => {
    if (!allowed("Receiving", "Edit") && !allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot post supplier receipts." };
    const shipment = state.supplierShipments.find((item) => item.id === shipmentId); const line = shipment?.lines.find((item) => item.sku === sku);
    if (!shipment || !line) return { ok: false, message: "Shipment line not found." };
    const remaining = line.quantity - line.receivedQty; if (quantity <= 0 || quantity > remaining) return { ok: false, message: `Receive between 1 and ${remaining} remaining pcs.` };
    const token = `supplier-receipt:${shipmentId}:${sku}:${line.receivedQty + quantity}`;
    const received = receiveExternal(state, { sku, destination: shipment.destinationLocation, quantity, actor: actor.name, reason: "Confirmed supplier shipment receipt", reference: shipmentId, token, authorized: true });
    if (!received.ok || !received.model) return { ok: false, message: received.message };
    const product = state.products.find((item) => item.sku === sku)!;
    const plated = createLicensePlate(received.model, { source: shipment.destinationLocation, sku, quantity, packaging: product.unit, sourceShipment: shipmentId, actor: actor.name, reason: "Supplier inbound handling unit", reference: shipmentId, token: `${token}:lp`, authorized: true });
    if (!plated.ok || !plated.model) return { ok: false, message: plated.message };
    const draft = plated.model as DemoState; const target = draft.supplierShipments.find((item) => item.id === shipmentId)!; const targetLine = target.lines.find((item) => item.sku === sku)!;
    targetLine.receivedQty += quantity; if (plated.lpId) targetLine.lpIds.push(plated.lpId); target.updatedAt = now(); target.updatedBy = actor.name;
    const complete = target.lines.every((item) => item.receivedQty === item.quantity); target.status = complete ? "Received" : "Part received"; if (complete) target.receivedAt = now();
    target.events.unshift({ at: now(), actor: actor.name, status: target.status, note: `${quantity} pcs ${sku} received into ${target.destinationLocation}; ${targetLine.quantity - targetLine.receivedQty} remain.` });
    audit(draft, "Supplier shipments", complete ? "Completed supplier receipt" : "Posted partial supplier receipt", shipmentId, `${quantity} pcs ${sku} · LP ${plated.lpId} · authoritative receipt ${received.transactionId}`);
    setState(draft); notify(`${quantity} pcs received; ${shipmentId} risk coverage recalculated.`); return { ok: true, message: "Supplier receipt posted.", movementId: received.transactionId, lpId: plated.lpId };
  };
  const escalateMaterialRisk = (planId: string, note: string): ActionResult => {
    if (!allowed("Operations", "Edit")) return { ok: false, message: "Risk escalation requires lead or supervisor access." };
    const plan = state.materialPlans.find((item) => item.id === planId); if (!plan) return { ok: false, message: "Material plan not found." };
    mutate((draft) => { const existing = draft.exceptions.find((item) => item.relatedRecord === planId && item.status !== "Resolved"); if (existing) { existing.status = "Escalated"; existing.owner = actor.name; existing.nextAction = note; existing.history = [...(existing.history ?? []), { at: now(), actor: actor.name, action: "Material risk escalated", note }]; } else draft.exceptions.unshift({ id: id("EX"), type: "24-hour material risk", severity: "Critical", status: "Escalated", owner: actor.name, sku: plan.sku, location: plan.locationId, relatedRecord: planId, nextAction: note, notes: "Escalated from the time-phased Material Risk Tracker.", createdAt: now(), history: [{ at: now(), actor: actor.name, action: "Material risk escalated", note }] }); audit(draft, "Material risk", "Escalated material exposure", planId, `${plan.sku}@${plan.locationId} · ${note}`); }, "Material risk escalated into exception management.");
    return { ok: true, message: "Risk escalated." };
  };
  const recordDowntime = (input: { area: string; reason: string; sku?: string; roId?: string; actual: boolean }): ActionResult => {
    if (!allowed("Operations", "Edit")) return { ok: false, message: "Downtime reporting requires supervisor operations access." };
    if (!input.area.trim() || !input.reason.trim()) return { ok: false, message: "Area and reason are required." };
    mutate((draft) => { const ref = id("DOWN"); draft.downtimeEvents.unshift({ id: ref, area: input.area, startAt: now(), reason: input.reason, sku: input.sku, roId: input.roId, reportedBy: actor.name, costBasis: input.actual ? "Actual recorded" : "Estimated exposure" }); audit(draft, "Downtime", input.actual ? "Recorded downtime event" : "Recorded downtime exposure", ref, `${input.area} · ${input.reason}`); }, input.actual ? "Downtime event recorded." : "Estimated exposure recorded; it is not counted as actual downtime.");
    return { ok: true, message: "Downtime record saved." };
  };
  const recordCost = (input: { category: CostEvent["category"]; record: string; description: string; amount: number; basis: CostEvent["basis"] }): ActionResult => {
    if (!allowed("Financial", "Edit")) return { ok: false, message: "Financial edit permission is required." };
    if (input.amount < 0 || !input.record.trim() || !input.description.trim()) return { ok: false, message: "Enter a record, description, and non-negative amount." };
    mutate((draft) => { const ref = id("COST"); draft.costEvents.unshift({ ...input, id: ref, at: now(), actor: actor.name }); audit(draft, "Operational cost", "Recorded cost event", ref, `${input.basis} · ${input.category} · $${input.amount.toFixed(2)} · ${input.record}`); }, "Cost event recorded once with its basis clearly labeled."); return { ok: true, message: "Cost recorded." };
  };
  const updateCostSettings = (patch: Partial<CostSettings>): ActionResult => {
    if (!allowed("Financial", "Edit")) return { ok: false, message: "Financial edit permission is required." };
    mutate((draft) => { Object.assign(draft.costSettings, patch, { updatedAt: now(), updatedBy: actor.name }); audit(draft, "Operational cost", "Updated cost assumptions", "COST-SETTINGS", Object.keys(patch).join(", ")); }, "Cost assumptions saved with audit history."); return { ok: true, message: "Settings saved." };
  };
  const savePassdown = (input: { shift: string; notes: string; owner: string; priority: ShiftPassdown["priority"]; nextAction: string; attachmentName?: string }): ActionResult => {
    if (!allowed("Operations", "Edit")) return { ok: false, message: "Shift pass-down requires lead or supervisor access." };
    if (!input.notes.trim() || !input.nextAction.trim()) return { ok: false, message: "Add concise notes and a next action." };
    mutate((draft) => { const ref = id("PASS"); draft.shiftPassdowns.unshift({ id: ref, shift: input.shift, createdAt: now(), createdBy: actor.name, status: "Draft", notes: input.notes, followUpOwner: input.owner, priority: input.priority, nextAction: input.nextAction, attachmentName: input.attachmentName, resolvedRecordIds: [] }); audit(draft, "Shift pass-down", "Saved shift pass-down", ref, `${input.shift} · ${input.owner} · ${input.priority}`); }, "Shift pass-down saved; unresolved records remain visible."); return { ok: true, message: "Pass-down saved." };
  };
  const createPO = (sku: string, qty: number) => { if (!allowed("Purchasing", "Create")) return notify("This role cannot create purchase orders."); const product = state.products.find((item) => item.sku === sku); if (!product || qty <= 0) return notify("Choose a valid product and quantity."); mutate((draft) => { const ref = `PO-26${50 + draft.purchaseOrders.length}`; draft.purchaseOrders.unshift({ id: ref, supplierId: product.supplierId, status: "Draft", expectedAt: "2026-10-20", lines: [{ sku, expected: qty, received: 0, damaged: 0 }], postedReceipts: [], approved: false }); audit(draft, "Purchasing", "Created draft purchase order", ref, `${qty} pcs ${sku}; not sent or paid`); }, "Draft purchase order created. Nothing was sent to a supplier."); };
  const setActor = (memberId: string) => mutate((draft) => { draft.actingMemberId = memberId; }, `Previewing as ${state.team.find((item) => item.id === memberId)?.role}.`);
  const updatePermissions = (memberId: string, area: string, enabled: boolean) => { if (!allowed("All", "Manage access")) return notify("Only the Owner can change permissions."); const member = state.team.find((item) => item.id === memberId); if (!member || member.role === "Owner") return notify("The final Owner is protected from permission changes."); mutate((draft) => { const target = draft.team.find((item) => item.id === memberId)!; target.permissions[area] = enabled ? ["View", "Edit"] : []; audit(draft, "Team & Access", "Updated role permissions", target.name, `${area}: ${enabled ? "View + Edit" : "No access"}`); }, "Permissions saved and enforced on actions."); };
  const updateLocation = (action: "add" | "toggle", payload: { id: string; zone?: string }): ActionResult => {
    if (!allowed("Inventory", "Edit")) return { ok: false, message: "This role cannot manage locations." };
    if (action === "add") {
      if (!/^[AB]-[A-Z0-9]+(?:-[A-Z0-9]+){1,3}$/.test(payload.id)) return { ok: false, message: "Use a structured ID such as A-D01-R01-L01." };
      if (state.locations.some((item) => item.id === payload.id)) return { ok: false, message: "That location identifier already exists." };
      mutate((draft) => { draft.locations.push({ id: payload.id, warehouse: payload.id.startsWith("A-") ? "Warehouse A" : "Warehouse B", zone: payload.zone || "Storage", label: payload.zone || "New storage location", type: "Reserve", active: true, purpose: "General", floorPositions: 2, stackHeight: 2, palletCapacity: 4, operationalMin: 0, maxQuantity: 192, replenishment: "By task", route: payload.id.startsWith("A-") ? "A-PRIMARY" : "B-SATELLITE", locationKind: "Storage" }); audit(draft, "Locations", "Created warehouse location", payload.id, payload.zone || "Storage"); }, "Location created."); return { ok: true, message: "Created" };
    }
    mutate((draft) => { const location = draft.locations.find((item) => item.id === payload.id)!; location.active = !location.active; audit(draft, "Locations", location.active ? "Activated location" : "Deactivated location", location.id, "Inventory cannot move into inactive locations"); }, "Location status updated."); return { ok: true, message: "Updated" };
  };
  const updateProduct = (sku: string, patch: Partial<Product>) => { if (!allowed("All", "Edit") && actor.role !== "Owner") return notify("Only the Owner can publish catalog changes."); mutate((draft) => { Object.assign(draft.products.find((item) => item.sku === sku)!, patch); audit(draft, "Product CMS", "Updated product", sku, Object.keys(patch).join(", ")); }, "Product saved to this browser session."); };
  const updateCMS = (patch: Partial<DemoState["cms"]>, publish = false) => { if (actor.role !== "Owner") return notify("Only the Owner can publish website content."); mutate((draft) => { Object.assign(draft.cms, patch); if (publish) draft.cms.published = true; audit(draft, "Website CMS", publish ? "Published website content" : "Saved website draft", "Public site", Object.keys(patch).join(", ")); }, publish ? "Website changes published in this session." : "Draft saved in this session."); };
  const startGuide = (kind: Guide["kind"]) => mutate((draft) => { draft.guide = { kind, active: true, step: 0, complete: false }; }, kind === "move" ? "Scan & Move guide started." : "Receive to Fulfill guide started.");
  const guideEvent = (event: string) => mutate((draft) => { const guide = draft.guide; if (event === "done") { guide.complete = false; guide.active = false; guide.step = 0; return; } if (!guide.active) return; const sequence = guide.kind === "move" ? ["enter-floor", "open-move", "scan-lp", "scan-destination", "confirm", "open-admin", "find-movement", "review-balances"] : ["open-po", "receive", "discrepancy", "putaway", "open-order", "allocate", "pick", "pack", "dispatch", "tracking"]; if (sequence[guide.step] === event) { guide.step += 1; if (guide.step >= sequence.length) { guide.complete = true; guide.active = false; } } });
  const reset = () => { const next = clone(initialState); setState(next); try { sessionStorage.removeItem(storageKey); sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch {} notify("Demo reset: LPs, buckets, routes, replenishment orders, trailers, permissions, exceptions, and audit restored."); };

  return <Context.Provider value={{ state, actor, toast, clearToast: () => setToast(""), reset, allowed, balanceFor, available, reconciliation: reconcileInventory(state), addCart, removeCart, submitOrder, allocateOrder, moveStock, moveLicensePlate, bulkMoveLicensePlates, partialMoveLicensePlate, createLP, holdLP, adjustBucket, setPhysicalBucket, loadTrailer, dispatchTrailer, receiveTrailer, moveTrailer, checkInTrailer, releaseTrailer, receivePO, completePutaway, pickLine, markPacked, dispatch, submitCount, approveCount, resolveException, createPO, createReplenishmentOrder, assignReplenishmentOrder, pickReplenishmentOrder, dropReplenishmentOrder, cancelReplenishmentOrder, authorizeReplenishmentOverride, updateException, updateShipmentEta, receiveSupplierShipment, escalateMaterialRisk, recordDowntime, recordCost, updateCostSettings, savePassdown, setActor, updatePermissions, updateLocation, updateProduct, updateCMS, startGuide, guideEvent }}>{ready ? children : <div className="loading">Loading NORTHLINE records…</div>}</Context.Provider>;
}

export function useDemo() { const context = useContext(Context); if (!context) throw new Error("useDemo requires DemoProvider"); return context; }
export const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
