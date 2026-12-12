import type { DemoState } from "./demo-context";
import { initialReplenishmentOrders, type MaterialPlan, type ReplenishmentOrder } from "./demo-data";
import { availableQuantity } from "./inventory-engine";

export const DEMO_OPERATING_TIME = "2026-10-09T09:30:00.000Z";
const seededOrders = new Set(initialReplenishmentOrders.map(order => order.id));

// Seeded work belongs to the fixed shift snapshot. Session orders carry real
// creation timestamps. Both views must compare timestamps on the same timeline.
export function roElapsedMinutes(order: Pick<ReplenishmentOrder, "id" | "createdAt">, now = Date.now()) {
  const asOf = seededOrders.has(order.id) ? Date.parse(DEMO_OPERATING_TIME) : now;
  return Math.max(0, Math.round((asOf - Date.parse(order.createdAt)) / 60_000));
}

export type RiskSeverity = "Critical" | "At Risk" | "Covered" | "Insufficient Data";
export type RiskInbound = { id: string; kind: "RO" | "Supplier shipment" | "Trailer"; quantity: number; eta: string; status: string };
export type MaterialRisk = {
  id: string; sku: string; description: string; warehouse: string; locationId: string; severity: RiskSeverity;
  cause: "Shortage" | "Delay" | "Discrepancy" | "Uncertainty" | "Covered"; localUsable: number; remoteUsable: number;
  rate: number | null; coverageHours: number | null; projectedRunout?: string; min: number; max: number;
  inbound: RiskInbound[]; relatedRos: string[]; trailerQuantity: number; explanation: string; recalculatedAt: string;
};

const hours = (start: string, end: string) => (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000;
const runningRate = (plan: MaterialPlan, time: Date) => {
  const hour = time.getUTCHours() + time.getUTCMinutes() / 60;
  return plan.windows.find((window) => hour >= window.startHour && hour < window.endHour)?.ratePcsPerHour ?? 0;
};

export function materialRisks(state: DemoState, asOf = DEMO_OPERATING_TIME): MaterialRisk[] {
  const now = new Date(asOf); const end = new Date(now.getTime() + 24 * 3_600_000);
  return state.materialPlans.map<MaterialRisk>((plan) => {
    const product = state.products.find((item) => item.sku === plan.sku);
    const location = state.locations.find((item) => item.id === plan.locationId);
    const localBuckets = state.balances.filter((item) => item.sku === plan.sku && item.locationId === plan.locationId);
    const localUsable = localBuckets.reduce((sum, bucket) => sum + availableQuantity(bucket), 0);
    const remoteUsable = state.balances.filter((item) => item.sku === plan.sku && item.locationId !== plan.locationId && !item.locationId.startsWith("TRL-")).reduce((sum, bucket) => sum + availableQuantity(bucket), 0);
    const ros = state.replenishmentOrders.filter((item) => item.sku === plan.sku && item.destinationLocation === plan.locationId && !["Completed", "Cancelled", "Blocked"].includes(item.status));
    const roInbound: RiskInbound[] = ros.map((ro) => ({ id: ro.id, kind: "RO", quantity: Math.max(0, ro.pickedQty - ro.droppedQty || ro.requestedQty - ro.droppedQty), eta: new Date(now.getTime() + (ro.status === "In custody" ? .5 : 1.5) * 3_600_000).toISOString(), status: ro.status }));
    const shipmentInbound: RiskInbound[] = state.supplierShipments.flatMap((shipment) => shipment.lines.filter((line) => line.sku === plan.sku && line.receivedQty < line.quantity && !["Cancelled", "Received"].includes(shipment.status)).map((line) => ({ id: shipment.id, kind: "Supplier shipment" as const, quantity: line.quantity - line.receivedQty, eta: shipment.eta, status: shipment.status })));
    const trailerInbound: RiskInbound[] = state.trailers.flatMap((trailer) => {
      if (trailer.destination !== plan.warehouse || ["Received", "Available"].includes(trailer.status)) return [];
      const qty = state.licensePlates.filter((lp) => trailer.lpIds.includes(lp.id) && !trailer.receivedLpIds.includes(lp.id) && lp.sku === plan.sku).reduce((sum, lp) => sum + lp.currentQty, 0);
      return qty ? [{ id: trailer.id, kind: "Trailer" as const, quantity: qty, eta: new Date(now.getTime() + 2 * 3_600_000).toISOString(), status: trailer.status }] : [];
    });
    const inbound = [...roInbound, ...shipmentInbound, ...trailerInbound].sort((a, b) => a.eta.localeCompare(b.eta));
    const rates = plan.windows.map((window) => window.ratePcsPerHour).filter((rate) => rate > 0); const rate = rates.length ? Math.max(...rates) : null;
    if (!rate) return { id: plan.id, sku: plan.sku, description: product?.name ?? plan.sku, warehouse: plan.warehouse, locationId: plan.locationId, severity: "Insufficient Data", cause: "Uncertainty", localUsable, remoteUsable, rate: null, coverageHours: null, min: location?.operationalMin ?? 0, max: location?.maxQuantity ?? 0, inbound, relatedRos: ros.map((ro) => ro.id), trailerQuantity: trailerInbound.reduce((sum, item) => sum + item.quantity, 0), explanation: "No approved consumption window is configured. Inventory is shown, but runout is not guessed.", recalculatedAt: asOf };
    let stock = localUsable; let runout: Date | undefined; const applied = new Set<string>();
    for (let cursor = new Date(now); cursor < end; cursor = new Date(cursor.getTime() + 15 * 60_000)) {
      for (const item of inbound) if (!applied.has(`${item.kind}:${item.id}`) && new Date(item.eta) <= cursor) { stock += item.quantity; applied.add(`${item.kind}:${item.id}`); }
      const demand = runningRate(plan, cursor) / 4;
      if (demand && stock < demand) { runout = cursor; break; }
      stock -= demand;
    }
    const coverageHours = runout ? Math.max(0, hours(asOf, runout.toISOString())) : 24;
    const delayed = shipmentInbound.some((item) => item.status === "Delayed");
    const openDiscrepancy = state.exceptions.some((item) => item.sku === plan.sku && item.status !== "Resolved" && /discrepancy|variance|short/i.test(item.type));
    const severity: RiskSeverity = runout ? coverageHours <= 4 ? "Critical" : "At Risk" : "Covered";
    const cause = severity === "Covered" ? "Covered" : delayed ? "Delay" : openDiscrepancy ? "Discrepancy" : "Shortage";
    return { id: plan.id, sku: plan.sku, description: product?.name ?? plan.sku, warehouse: plan.warehouse, locationId: plan.locationId, severity, cause, localUsable, remoteUsable, rate, coverageHours, projectedRunout: runout?.toISOString(), min: location?.operationalMin ?? 0, max: location?.maxQuantity ?? 0, inbound, relatedRos: ros.map((ro) => ro.id), trailerQuantity: trailerInbound.reduce((sum, item) => sum + item.quantity, 0), explanation: runout ? `${localUsable} usable pcs plus time-phased arrivals do not cover the next 24 operating hours.` : "Local usable stock and arrivals cover configured operating windows for the next 24 hours.", recalculatedAt: asOf };
  }).sort((a, b) => ["Critical", "At Risk", "Insufficient Data", "Covered"].indexOf(a.severity) - ["Critical", "At Risk", "Insufficient Data", "Covered"].indexOf(b.severity));
}

export function roPerformance(state: DemoState) {
  const completed = state.replenishmentOrders.filter((ro) => ro.status === "Completed");
  const measurable = completed.filter((ro) => ro.pickedAt && ro.droppedAt);
  const target = state.costSettings.roTargetMinutes;
  const durations = measurable.map((ro) => hours(ro.pickedAt!, ro.droppedAt!) * 60);
  const onTime = durations.filter((minutes) => minutes <= target).length;
  const open = state.replenishmentOrders.filter((ro) => !["Completed", "Cancelled"].includes(ro.status));
  return { completed: completed.length, open: open.length, cancelled: state.replenishmentOrders.filter((ro) => ro.status === "Cancelled").length, measurable: measurable.length, onTimePercent: measurable.length ? Math.round(onTime / measurable.length * 100) : null, averagePickToDropMinutes: durations.length ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length) : null, overdue: open.filter((ro) => ro.priority === "Critical" || ro.status === "Blocked").length, targetMinutes: target };
}

export function dockPerformance(state: DemoState, asOf = DEMO_OPERATING_TIME) {
  const completed = state.trailers.flatMap((trailer) => trailer.history.filter((event) => event.action === "RELEASE" && event.dwellSeconds !== undefined).map((event) => ({ trailerId: trailer.id, seconds: event.dwellSeconds! })));
  const active = state.trailers.filter((trailer) => trailer.dockId && trailer.arrivedAt).map((trailer) => ({ trailerId: trailer.id, dockId: trailer.dockId!, seconds: Math.max(0, (new Date(asOf).getTime() - new Date(trailer.arrivedAt!).getTime()) / 1000) }));
  const targetSeconds = state.costSettings.liveUnloadTargetMinutes * 60;
  return { active, completed, targetMinutes: state.costSettings.liveUnloadTargetMinutes, onTimePercent: completed.length ? Math.round(completed.filter((item) => item.seconds <= targetSeconds).length / completed.length * 100) : null, availableDocks: state.docks.filter((dock) => dock.status === "Available").length };
}

export function downtimeCost(state: DemoState, asOf = DEMO_OPERATING_TIME) {
  return state.downtimeEvents.map((event) => { const end = event.endAt ?? asOf; const durationHours = Math.max(0, hours(event.startAt, end)); const amount = event.costOverride ?? durationHours * state.costSettings.downtimePerHour; return { ...event, durationHours, amount }; });
}

export function costTotals(state: DemoState) {
  const downtime = downtimeCost(state);
  const events = [...state.costEvents, ...downtime.map((item) => ({ id: item.id, category: "Downtime" as const, record: item.roId ?? item.id, description: item.reason, amount: item.amount, basis: item.costBasis, at: item.startAt, actor: item.reportedBy }))];
  return { events, actual: events.filter((item) => item.basis === "Actual recorded").reduce((sum, item) => sum + item.amount, 0), exposure: events.filter((item) => item.basis === "Estimated exposure").reduce((sum, item) => sum + item.amount, 0) };
}

export function employeeActivity(state: DemoState) {
  return state.team.map((member) => { const movements = state.movements.filter((item) => item.actor === member.name); const audit = state.audit.filter((item) => item.actor === member.name); const last = [...movements.map((item) => item.at), ...audit.map((item) => item.at)].sort().at(-1); return { id: member.id, name: member.name, role: member.role, movements: movements.length, roActions: audit.filter((item) => item.area === "Replenishment").length, adjustments: movements.filter((item) => item.action === "ADJUSTMENT" || item.action === "CYCLE_COUNT").length, exceptions: state.exceptions.filter((item) => item.owner === member.name).length, lastActivity: last }; });
}
