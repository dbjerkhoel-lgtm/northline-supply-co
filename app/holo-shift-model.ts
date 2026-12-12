import {
  initialBalances,
  initialDocks,
  initialLicensePlates,
  initialReplenishmentOrders,
  initialRoutes,
  initialTrailers,
  locations,
  products,
} from "./demo-data";
import { availableQuantity, physicalCapacity } from "./inventory-engine";
import { waypointForZone } from "./holo-floor-renderer";

/** A presentation-only projection. No session records or transactions are written. */
export const HOLO_SHIFT_DISCLOSURE = "Fictional sample shift replay · isolated projection · no operational records change";

export type HoloShiftZoneId =
  | "receiving" | "hold" | "aisle-a" | "aisle-b" | "aisle-c"
  | "bulk" | "picking" | "packing" | "dispatch" | "custody"
  | "warehouse-b" | "trailers";

export type HoloShiftZone = {
  id: HoloShiftZoneId;
  label: string;
  x: number;
  y: number;
  locationIds: string[];
  baselinePieces: number;
  href: string;
};

export type HoloShiftViewId = "D01" | "D02" | "D03";
export type HoloShiftView = {
  id: HoloShiftViewId;
  label: string;
  zoneIds: HoloShiftZoneId[];
  focusZoneIds: HoloShiftZoneId[];
  layout: { zoneId: HoloShiftZoneId; x: number; y: number }[];
};

/** Views are lenses over the same replay; their stock totals are not additive. */
const viewDefinitions: Omit<HoloShiftView, "layout">[] = [
  {
    id: "D01",
    label: "Receiving & Aisle A",
    zoneIds: ["receiving", "hold", "aisle-a", "trailers"],
    focusZoneIds: ["receiving", "aisle-a", "trailers"],
  },
  {
    id: "D02",
    label: "Reserve & Pick Aisles",
    zoneIds: ["aisle-a", "aisle-b", "aisle-c", "bulk", "picking", "custody"],
    focusZoneIds: ["aisle-b", "aisle-c", "bulk", "picking"],
  },
  {
    id: "D03",
    label: "Packing & Dispatch",
    zoneIds: ["picking", "packing", "dispatch", "custody", "warehouse-b"],
    focusZoneIds: ["packing", "dispatch", "custody"],
  },
];

// Data labels and travel paths use the renderer's same collision-free waypoints.
export const HOLO_SHIFT_VIEWS: HoloShiftView[] = viewDefinitions.map((view) => ({
  ...view,
  layout: view.zoneIds.map((zoneId) => ({ zoneId, ...waypointForZone(zoneId, view.id)! })),
}));

export type HoloShiftEvent = {
  id: string;
  kind: "inbound" | "pick" | "drop" | "outbound-staging";
  label: string;
  recordId: string;
  sku: string;
  quantity: number;
  fromZoneId: HoloShiftZoneId;
  toZoneId: HoloShiftZoneId;
  sourceLocation: string;
  destinationLocation: string;
  href: string;
  start: number;
  end: number;
  lpId?: string;
  dockId?: string;
};

const zoneFor = (locationId: string): HoloShiftZoneId => {
  if (locationId.startsWith("TRL-")) return "trailers";
  if (locationId.startsWith("B-")) return "warehouse-b";
  if (locationId === "A-RECV-01") return "receiving";
  if (locationId === "A-HOLD-01") return "hold";
  if (locationId === "A-BULK-01") return "bulk";
  if (locationId === "A-PICK-01") return "picking";
  if (locationId === "A-PACK-01") return "packing";
  if (locationId === "A-DISP-01") return "dispatch";
  if (locationId === "A-CUST-01") return "custody";
  if (locationId.startsWith("A-A")) return "aisle-a";
  if (locationId.startsWith("A-B")) return "aisle-b";
  return "aisle-c";
};

const zoneLayout: { id: HoloShiftZoneId; label: string; x: number; y: number }[] = [
  { id: "receiving", label: "Receiving Dock", x: .12, y: .19 },
  { id: "hold", label: "Quality Hold", x: .12, y: .41 },
  { id: "aisle-a", label: "Aisle A", x: .35, y: .2 },
  { id: "aisle-b", label: "Aisle B", x: .5, y: .2 },
  { id: "aisle-c", label: "Aisle C", x: .65, y: .2 },
  { id: "bulk", label: "Bulk Storage", x: .46, y: .46 },
  { id: "picking", label: "Picking Area", x: .66, y: .47 },
  { id: "packing", label: "Packing", x: .84, y: .43 },
  { id: "dispatch", label: "Dispatch", x: .84, y: .69 },
  { id: "custody", label: "Mobile Route", x: .55, y: .7 },
  { id: "warehouse-b", label: "Warehouse B", x: .35, y: .85 },
  { id: "trailers", label: "Mobile Inventory", x: .12, y: .72 },
];

export const HOLO_SHIFT_ZONES: HoloShiftZone[] = zoneLayout.map((zone) => {
  const locationIds = locations.filter((location) => zoneFor(location.id) === zone.id).map((location) => location.id);
  const query = locationIds.length === 1 ? locationIds[0]
    : zone.id === "warehouse-b" ? "Warehouse B"
    : zone.id === "trailers" ? "TR-"
    : locationIds[0]?.slice(0, 3) ?? zone.label;
  return {
    ...zone,
    locationIds,
    baselinePieces: initialBalances.filter((bucket) => zoneFor(bucket.locationId) === zone.id)
      .reduce((sum, bucket) => sum + bucket.onHand + bucket.inTransit, 0),
    href: `/admin/monitors/inventory?query=${encodeURIComponent(query)}`,
  };
});

type ProjectionBucket = { network: number; usable: number; picked: number; transit: number };
type UnscheduledEvent = Omit<HoloShiftEvent, "start" | "end">;
const keyFor = (sku: string, locationId: string) => `${sku}|${locationId}`;

function buildProjection(): HoloShiftEvent[] {
  // Independent numeric copies only: the imported baseline is never modified.
  const buckets = new Map<string, ProjectionBucket>(initialBalances.map((bucket) => [keyFor(bucket.sku, bucket.locationId), {
    network: bucket.onHand + bucket.inTransit,
    usable: availableQuantity(bucket),
    picked: bucket.picked,
    transit: bucket.inTransit,
  }]));
  const events: UnscheduledEvent[] = [];
  const bucketFor = (sku: string, locationId: string) => {
    const key = keyFor(sku, locationId);
    if (!buckets.has(key)) buckets.set(key, { network: 0, usable: 0, picked: 0, transit: 0 });
    return buckets.get(key)!;
  };
  const add = (event: Omit<UnscheduledEvent, "id" | "fromZoneId" | "toZoneId">) => {
    const source = bucketFor(event.sku, event.sourceLocation);
    const destination = bucketFor(event.sku, event.destinationLocation);
    const location = locations.find((item) => item.id === event.destinationLocation);
    const product = products.find((item) => item.sku === event.sku);
    if (!location?.active || !product) return 0;
    if (location.purpose === "Dedicated" && location.assignedSku && location.assignedSku !== event.sku) return 0;
    const eligible = event.kind === "inbound" ? source.transit : event.kind === "drop" ? source.picked : source.usable;
    const room = Math.max(0, Math.min(location.maxQuantity, physicalCapacity(location, product)) - destination.network);
    const quantity = Math.max(0, Math.floor(Math.min(event.quantity, eligible, room)));
    if (!quantity) return 0;
    source.network -= quantity;
    destination.network += quantity;
    if (event.kind === "inbound") source.transit -= quantity;
    else if (event.kind === "drop") source.picked -= quantity;
    else source.usable -= quantity;
    if (event.kind === "pick") destination.picked += quantity;
    else destination.usable += quantity;
    events.push({ ...event, quantity, id: `projection-${events.length + 1}`, fromZoneId: zoneFor(event.sourceLocation), toZoneId: zoneFor(event.destinationLocation) });
    return quantity;
  };

  for (const trailer of initialTrailers.filter((item) => item.status === "In transit")) {
    const dock = initialDocks.find((item) => item.warehouse === trailer.destination && item.status === "Available");
    const receiving = locations.find((item) => item.warehouse === trailer.destination && item.type === "Receiving" && item.active);
    if (!receiving) continue;
    for (const lpId of trailer.lpIds.filter((id) => !trailer.receivedLpIds.includes(id))) {
      const lp = initialLicensePlates.find((item) => item.id === lpId && item.status === "In transit");
      if (lp) add({ kind: "inbound", label: "Projected trailer receipt", recordId: trailer.id, sku: lp.sku, quantity: lp.currentQty, sourceLocation: trailer.locationId, destinationLocation: receiving.id, href: `/admin/monitors/inventory?query=${encodeURIComponent(lp.id)}`, lpId: lp.id, dockId: dock?.id });
    }
  }

  for (const ro of initialReplenishmentOrders.filter((item) => !["Completed", "Cancelled", "Blocked"].includes(item.status))) {
    const route = initialRoutes.find((item) => item.id === ro.routeId && item.status === "Active");
    if (!route) continue;
    const remaining = Math.max(0, ro.requestedQty - ro.pickedQty);
    const href = `/admin/monitors/ro?query=${encodeURIComponent(ro.id)}`;
    const picked = add({ kind: "pick", label: "Projected route pick", recordId: ro.id, sku: ro.sku, quantity: remaining, sourceLocation: ro.sourceLocation, destinationLocation: route.custodyLocation, href });
    add({ kind: "drop", label: "Projected route drop", recordId: ro.id, sku: ro.sku, quantity: picked + Math.max(0, ro.pickedQty - ro.droppedQty), sourceLocation: route.custodyLocation, destinationLocation: ro.destinationLocation, href });
  }

  // Staging remains inside the modeled network; it is not a customer shipment.
  const completed = initialReplenishmentOrders.find((item) => item.status === "Completed" && locations.some((location) => location.id === item.destinationLocation && location.type === "Packing"));
  const dispatch = completed && locations.find((location) => location.warehouse === locations.find((item) => item.id === completed.destinationLocation)?.warehouse && location.type === "Dispatch" && location.active);
  if (completed && dispatch) add({ kind: "outbound-staging", label: "Projected outbound staging", recordId: completed.id, sku: completed.sku, quantity: completed.droppedQty, sourceLocation: completed.destinationLocation, destinationLocation: dispatch.id, href: `/admin/monitors/ro?query=${encodeURIComponent(completed.id)}` });

  return events.map((event, index) => ({ ...event, start: index / events.length, end: (index + 1) / events.length }));
}

export const HOLO_SHIFT_EVENTS = buildProjection();
export const HOLO_SHIFT_ROUTES = initialRoutes.filter((route) => route.status === "Active").map((route) => ({
  id: route.id,
  label: route.name,
  warehouse: route.warehouse,
  custodyLocation: route.custodyLocation,
  stops: [...route.stops],
  href: `/admin/monitors/ro?query=${encodeURIComponent(route.id)}`,
}));

export function getHoloShiftSnapshot(value: number, viewId: HoloShiftViewId = "D01") {
  const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const zones = HOLO_SHIFT_ZONES.map((zone) => ({ ...zone, currentPieces: zone.baselinePieces, inboundPieces: 0, outboundPieces: 0 }));
  const events = HOLO_SHIFT_EVENTS.map((event) => {
    const fraction = Math.min(1, Math.max(0, (progress - event.start) / (event.end - event.start)));
    const movedPieces = Math.floor(event.quantity * fraction);
    const source = zones.find((zone) => zone.id === event.fromZoneId)!;
    const destination = zones.find((zone) => zone.id === event.toZoneId)!;
    source.currentPieces -= movedPieces;
    source.outboundPieces += movedPieces;
    destination.currentPieces += movedPieces;
    destination.inboundPieces += movedPieces;
    const state: "waiting" | "active" | "complete" = progress >= event.end ? "complete" : progress >= event.start ? "active" : "waiting";
    return { ...event, movedPieces, state };
  });
  const activeEvent = events.find((event) => event.state === "active");
  const baselinePieces = zones.reduce((sum, zone) => sum + zone.baselinePieces, 0);
  const currentPieces = zones.reduce((sum, zone) => sum + zone.currentPieces, 0);
  const docks = initialDocks.map((dock) => ({ id: dock.id, label: dock.label, baselineStatus: dock.status, replayActive: activeEvent?.dockId === dock.id }));
  const selectedView = HOLO_SHIFT_VIEWS.find((view) => view.id === viewId) ?? HOLO_SHIFT_VIEWS[0];
  const selectedZones = new Set(selectedView.zoneIds);
  const viewZones = selectedView.layout.map((position) => ({
    ...zones.find((zone) => zone.id === position.zoneId)!,
    x: position.x,
    y: position.y,
  }));
  const viewEvents = events.filter((event) => selectedZones.has(event.fromZoneId) || selectedZones.has(event.toZoneId));
  const trackedBaselinePieces = viewZones.reduce((sum, zone) => sum + zone.baselinePieces, 0);
  const trackedCurrentPieces = viewZones.reduce((sum, zone) => sum + zone.currentPieces, 0);
  // Only crossings change the subset total; transfers within a view cancel out.
  const trackedInboundPieces = events.filter((event) => !selectedZones.has(event.fromZoneId) && selectedZones.has(event.toZoneId))
    .reduce((sum, event) => sum + event.movedPieces, 0);
  const trackedOutboundPieces = events.filter((event) => selectedZones.has(event.fromZoneId) && !selectedZones.has(event.toZoneId))
    .reduce((sum, event) => sum + event.movedPieces, 0);
  const trackedExpectedPieces = trackedBaselinePieces + trackedInboundPieces - trackedOutboundPieces;
  return {
    progress,
    zones,
    events,
    activeEvent,
    completedMoves: events.filter((event) => event.state === "complete").length,
    movedPieces: events.reduce((sum, event) => sum + event.movedPieces, 0),
    baselinePieces,
    currentPieces,
    reconciliationVariance: currentPieces - baselinePieces,
    inboundLPs: events.filter((event) => event.kind === "inbound" && event.state === "complete").length,
    availableDocks: docks.filter((dock) => dock.baselineStatus === "Available" && !dock.replayActive).length,
    docks,
    selectedView,
    viewZones,
    viewEvents,
    trackedZoneCount: viewZones.length,
    trackedLocationCount: viewZones.reduce((sum, zone) => sum + zone.locationIds.length, 0),
    trackedEventCount: viewEvents.length,
    trackedCompletedMoves: viewEvents.filter((event) => event.state === "complete").length,
    trackedBaselinePieces,
    trackedCurrentPieces,
    trackedInboundPieces,
    trackedOutboundPieces,
    trackedExpectedPieces,
    trackedNetDelta: trackedCurrentPieces - trackedBaselinePieces,
    trackedReconciliationVariance: trackedCurrentPieces - trackedExpectedPieces,
  };
}
