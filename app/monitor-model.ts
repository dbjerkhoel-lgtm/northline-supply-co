import type { DemoState } from "./demo-context";
import type { Location, ReplenishmentOrder } from "./demo-data";
import { availableQuantity } from "./inventory-engine";

export type InventoryMonitorRow = {
  id: string; kind: "LP" | "Unassigned"; sku: string; description: string; quantity: number;
  warehouse: string; location: string; trailer: string; status: string; updatedAt: string; updatedBy: string;
};

export type AdjustmentMonitorRow = {
  id: string; sku: string; description: string; warehouse: string; location: string;
  previous: number; next: number; difference: number; reason: string; actor: string; at: string;
};

export type HealthState = "Red" | "Yellow" | "Green" | "Not configured";
export type LocationHealth = {
  state: HealthState; quantity: number; minimum: number; maximum: number; sku?: string;
  bucketCount: number; explanation: string;
};

export function inventoryRows(state: DemoState): InventoryMonitorRow[] {
  const plates: InventoryMonitorRow[] = state.licensePlates.map((lp) => {
    const product = state.products.find((item) => item.sku === lp.sku);
    const trailer = state.trailers.find((item) => item.lpIds.includes(lp.id) && !item.receivedLpIds.includes(lp.id));
    const location = state.locations.find((item) => item.id === lp.locationId);
    const movement = state.movements.find((item) => item.lpId === lp.id);
    const history = [...lp.history].sort((a, b) => b.at.localeCompare(a.at))[0];
    return {
      id: lp.id, kind: "LP", sku: lp.sku, description: product?.name ?? "Unknown product", quantity: lp.currentQty,
      warehouse: location?.warehouse ?? trailer?.destination ?? "Network transfer",
      location: trailer ? (trailer.dockId ?? trailer.yardLocationId) : lp.locationId,
      trailer: trailer?.id ?? "—", status: lp.status,
      updatedAt: history?.at ?? movement?.at ?? lp.createdAt,
      updatedBy: history?.actor ?? movement?.actor ?? "Baseline import",
    };
  });

  const unassigned: InventoryMonitorRow[] = state.balances.flatMap((bucket) => {
    const associated = state.licensePlates
      .filter((lp) => lp.sku === bucket.sku && lp.locationId === bucket.locationId && lp.status !== "Depleted")
      .reduce((sum, lp) => sum + lp.currentQty, 0);
    const quantity = Math.max(0, bucket.onHand + bucket.inTransit - associated);
    if (!quantity) return [];
    const product = state.products.find((item) => item.sku === bucket.sku);
    const location = state.locations.find((item) => item.id === bucket.locationId);
    const trailer = state.trailers.find((item) => item.locationId === bucket.locationId);
    const last = state.movements.find((item) => item.sku === bucket.sku && (item.source === bucket.locationId || item.destination === bucket.locationId));
    return [{
      id: `UNASSIGNED:${bucket.sku}:${bucket.locationId}`, kind: "Unassigned" as const, sku: bucket.sku,
      description: product?.name ?? "Unknown product", quantity,
      warehouse: location?.warehouse ?? trailer?.destination ?? "Network transfer",
      location: trailer ? (trailer.dockId ?? trailer.yardLocationId) : bucket.locationId,
      trailer: trailer?.id ?? "—", status: bucket.held ? "Partially held" : "Available",
      updatedAt: bucket.lastMovement, updatedBy: last?.actor ?? "Baseline import",
    }];
  });
  return [...plates, ...unassigned];
}

export function roDisplayStatus(ro: ReplenishmentOrder): string {
  if (ro.status === "Cancelled") return "Cancelled";
  if (ro.status === "Blocked") return "Exception";
  if (ro.status === "Completed") return "Dropped";
  if (ro.droppedQty > 0 && ro.droppedQty < ro.requestedQty) return "Partially Dropped";
  if (ro.pickedQty > 0 && ro.pickedQty < ro.requestedQty) return ro.droppedQty < ro.pickedQty ? "In Custody" : "Partially Picked";
  if (ro.pickedQty === ro.requestedQty && ro.droppedQty === 0) return "In Custody";
  return ro.status;
}

export function adjustmentRows(state: DemoState): AdjustmentMonitorRow[] {
  return state.movements.filter((movement) => movement.action === "ADJUSTMENT" || movement.action === "CYCLE_COUNT").map((movement) => {
    const location = state.locations.find((item) => item.id === movement.destination);
    const product = state.products.find((item) => item.sku === movement.sku);
    return {
      id: movement.id, sku: movement.sku, description: product?.name ?? "Unknown product",
      warehouse: location?.warehouse ?? "Network", location: movement.destination,
      previous: movement.beforeDestination, next: movement.afterDestination,
      difference: movement.afterDestination - movement.beforeDestination,
      reason: movement.reason, actor: movement.actor, at: movement.at,
    };
  });
}

export function locationHealth(state: DemoState, location: Location): LocationHealth {
  const buckets = state.balances.filter((bucket) => bucket.locationId === location.id);
  if (location.purpose !== "Dedicated" || !location.assignedSku || location.maxQuantity <= 0) {
    return {
      state: "Not configured", quantity: buckets.reduce((sum, bucket) => sum + availableQuantity(bucket), 0),
      minimum: 0, maximum: location.maxQuantity, bucketCount: buckets.length,
      explanation: "General-purpose location; unrelated SKU quantities are not combined for Min/Max health.",
    };
  }
  const bucket = buckets.find((item) => item.sku === location.assignedSku);
  const quantity = bucket ? availableQuantity(bucket) : 0;
  const threshold = location.maxQuantity * .75;
  const health: HealthState = quantity < location.operationalMin ? "Red" : quantity < threshold ? "Yellow" : "Green";
  return {
    state: health, quantity, minimum: location.operationalMin, maximum: location.maxQuantity,
    sku: location.assignedSku, bucketCount: buckets.length,
    explanation: buckets.length > 1
      ? `Dedicated ${location.assignedSku} bucket drives health; ${buckets.length - 1} additional bucket${buckets.length === 2 ? " is" : "s are"} listed separately.`
      : `Dedicated ${location.assignedSku} bucket uses its configured Min and physical-capacity Max.`,
  };
}
