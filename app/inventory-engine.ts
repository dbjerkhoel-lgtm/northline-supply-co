import type {
  Balance,
  LicensePlate,
  Location,
  Movement,
  MovementAction,
  Product,
  Trailer,
} from "./demo-data";

export type InventoryModel = {
  products: Product[];
  locations: Location[];
  balances: Balance[];
  movements: Movement[];
  licensePlates: LicensePlate[];
  trailers: Trailer[];
  processedTokens: string[];
  idCounter: number;
};

export type EngineResult = {
  ok: boolean;
  message: string;
  model?: InventoryModel;
  transactionId?: string;
  lpId?: string;
};

type CommonInput = {
  actor: string;
  reason: string;
  reference: string;
  token: string;
  authorized: boolean;
  at?: string;
};

const clone = <T,>(value: T): T => structuredClone(value);
const timestamp = (value?: string) => value ?? new Date().toISOString();

export const availableQuantity = (bucket: Balance) =>
  Math.max(0, bucket.onHand - bucket.reserved - bucket.held - bucket.picked);

export const networkQuantity = (bucket: Balance) => bucket.onHand + bucket.inTransit;

// A label identifies stock already included in its bucket. A count of loose
// pieces cannot tell us which LP to shrink, or release any trailer custody.
export function plateCoverage(model: InventoryModel, bucket: Balance) {
  let onHand = 0, inTransit = 0;
  for (const lp of model.licensePlates) {
    if (lp.sku !== bucket.sku || lp.locationId !== bucket.locationId || lp.status === "Depleted") continue;
    if (lp.status === "In transit") inTransit += lp.currentQty;
    else onHand += lp.currentQty;
  }
  return { onHand, inTransit };
}

function coverageIssue(model: InventoryModel, bucket: Balance, nextOnHand: number) {
  const covered = plateCoverage(model, bucket).onHand;
  return nextOnHand < covered
    ? `Active LPs account for ${covered} pcs at ${bucket.locationId}. Verify the labels and move or split the affected LPs before reducing stock below ${covered} pcs.`
    : "";
}

export function physicalCapacity(location: Location, product: Product) {
  const palletSlots = Math.max(
    1,
    Math.min(location.palletCapacity, location.floorPositions * location.stackHeight),
  );
  return palletSlots * product.packaging.piecesPerPallet;
}

const nextId = (model: InventoryModel, prefix: string) => {
  model.idCounter += 1;
  return `${prefix}-${String(model.idCounter).padStart(6, "0")}`;
};

const bucketFor = (model: InventoryModel, sku: string, locationId: string) => {
  let bucket = model.balances.find(
    (row) => row.sku === sku && row.locationId === locationId,
  );
  if (!bucket) {
    bucket = {
      sku,
      locationId,
      onHand: 0,
      reserved: 0,
      held: 0,
      picked: 0,
      inTransit: 0,
      lastMovement: new Date(0).toISOString(),
    };
    model.balances.push(bucket);
  }
  return bucket;
};

const productFor = (model: InventoryModel, sku: string) =>
  model.products.find((product) => product.sku === sku);

const destinationIssue = (
  model: InventoryModel,
  sku: string,
  destinationId: string,
  quantity: number,
  overrideCompatibility = false,
) => {
  const location = model.locations.find((item) => item.id === destinationId);
  const product = productFor(model, sku);
  if (!location?.active) return "Destination is invalid or inactive.";
  if (!product) return "The LP product could not be resolved.";
  if (
    !overrideCompatibility &&
    location.purpose === "Dedicated" &&
    location.assignedSku &&
    location.assignedSku !== sku
  ) {
    return `${location.id} is dedicated to ${location.assignedSku}.`;
  }
  if (!overrideCompatibility && location.packaging && location.purpose === "Dedicated" && location.packaging !== product.unit) {
    return `${location.id} is configured for ${location.packaging} handling units.`;
  }
  const destination = bucketFor(model, sku, destinationId);
  const capacity = Math.min(location.maxQuantity, physicalCapacity(location, product));
  if (destination.onHand + destination.inTransit + quantity > capacity) {
    return `${location.id} capacity is ${capacity} pcs; this drop would exceed it.`;
  }
  return "";
};

const duplicateIssue = (model: InventoryModel, token: string) => {
  if (!token.trim()) return "A transaction token is required.";
  return model.processedTokens.includes(token)
    ? "This scan transaction was already processed. Duplicate posting was prevented."
    : "";
};

type AppendInput = {
  action: MovementAction;
  actor: string;
  sku: string;
  source: string;
  destination: string;
  quantity: number;
  unit: string;
  reason: string;
  reference: string;
  beforeSource: number;
  afterSource: number;
  beforeDestination: number;
  afterDestination: number;
  token: string;
  lpId?: string;
  relatedRecord?: string;
  at?: string;
};

const appendTransaction = (model: InventoryModel, input: AppendInput) => {
  const id = nextId(model, "TX");
  const at = timestamp(input.at);
  model.movements.unshift({
    id,
    at,
    actor: input.actor,
    sku: input.sku,
    source: input.source,
    destination: input.destination,
    quantity: input.quantity,
    unit: input.unit,
    reason: input.reason,
    reference: input.reference,
    beforeSource: input.beforeSource,
    afterSource: input.afterSource,
    beforeDestination: input.beforeDestination,
    afterDestination: input.afterDestination,
    action: input.action,
    lpId: input.lpId,
    token: input.token,
    relatedRecord: input.relatedRecord,
  });
  model.processedTokens.push(input.token);
  if (input.lpId) {
    const lp = model.licensePlates.find((item) => item.id === input.lpId);
    lp?.history.unshift({
      transactionId: id,
      at,
      actor: input.actor,
      action: input.action,
      source: input.source,
      destination: input.destination,
      quantity: input.quantity,
      reason: input.reason,
      reference: input.reference,
    });
  }
  return id;
};

const denied = (authorized: boolean, message: string): EngineResult | null =>
  authorized ? null : { ok: false, message };

export function fullLicensePlateMove(
  current: InventoryModel,
  input: CommonInput & { lpId: string; destination: string; action?: MovementAction },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot move license plates.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  const model = clone(current);
  const lp = model.licensePlates.find((item) => item.id === input.lpId);
  if (!lp) return { ok: false, message: "License plate not found." };
  if (["Held", "In transit", "Depleted"].includes(lp.status)) {
    return { ok: false, message: `${lp.id} is ${lp.status.toLowerCase()} and cannot use a normal move.` };
  }
  if (lp.locationId === input.destination) {
    return { ok: false, message: "The LP is already at that destination." };
  }
  const issue = destinationIssue(model, lp.sku, input.destination, lp.currentQty);
  if (issue) return { ok: false, message: issue };
  const source = bucketFor(model, lp.sku, lp.locationId);
  const destination = bucketFor(model, lp.sku, input.destination);
  if (availableQuantity(source) < lp.currentQty) {
    return {
      ok: false,
      message: `Only ${availableQuantity(source)} unreserved pieces are available in ${source.locationId}.`,
    };
  }
  const beforeSource = source.onHand;
  const beforeDestination = destination.onHand;
  source.onHand -= lp.currentQty;
  destination.onHand += lp.currentQty;
  const at = timestamp(input.at);
  source.lastMovement = destination.lastMovement = at;
  const originalSource = lp.locationId;
  lp.locationId = input.destination;
  lp.status = input.action === "TRAILER_LOAD" ? "Loaded" : "Available";
  lp.physicalState = input.action === "TRAILER_LOAD" ? "On trailer · not dispatched" : "Stored";
  const transactionId = appendTransaction(model, {
    action: input.action ?? "FULL_LP_MOVE",
    actor: input.actor,
    sku: lp.sku,
    source: originalSource,
    destination: input.destination,
    quantity: lp.currentQty,
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource,
    afterSource: source.onHand,
    beforeDestination,
    afterDestination: destination.onHand,
    token: input.token,
    lpId: lp.id,
    relatedRecord: input.reference,
    at,
  });
  return { ok: true, message: `${lp.id} moved to ${input.destination}.`, model, transactionId, lpId: lp.id };
}

export function partialLicensePlateMove(
  current: InventoryModel,
  input: CommonInput & { lpId: string; quantity: number; destination: string },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot make partial LP moves.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  const model = clone(current);
  const parent = model.licensePlates.find((item) => item.id === input.lpId);
  if (!parent) return { ok: false, message: "License plate not found." };
  if (parent.status !== "Available" && parent.status !== "Received") {
    return { ok: false, message: `${parent.id} is not available for a partial move.` };
  }
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity >= parent.currentQty) {
    return { ok: false, message: `Enter a partial quantity from 1 to ${Math.max(1, parent.currentQty - 1)}.` };
  }
  const issue = destinationIssue(model, parent.sku, input.destination, input.quantity);
  if (issue) return { ok: false, message: issue };
  const source = bucketFor(model, parent.sku, parent.locationId);
  const destination = bucketFor(model, parent.sku, input.destination);
  if (availableQuantity(source) < input.quantity) {
    return { ok: false, message: "The source bucket does not have enough unreserved quantity." };
  }
  const beforeSource = source.onHand;
  const beforeDestination = destination.onHand;
  source.onHand -= input.quantity;
  destination.onHand += input.quantity;
  const at = timestamp(input.at);
  source.lastMovement = destination.lastMovement = at;
  const childId = nextId(model, "LP-SPLIT");
  const child: LicensePlate = {
    ...clone(parent),
    id: childId,
    originalQty: input.quantity,
    currentQty: input.quantity,
    locationId: input.destination,
    status: "Available",
    physicalState: "Stored · split handling unit",
    parentLpId: parent.id,
    originReference: parent.originReference,
    createdAt: at,
    history: [],
  };
  parent.currentQty -= input.quantity;
  model.licensePlates.push(child);
  const transactionId = appendTransaction(model, {
    action: "PARTIAL_LP_MOVE",
    actor: input.actor,
    sku: parent.sku,
    source: parent.locationId,
    destination: input.destination,
    quantity: input.quantity,
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource,
    afterSource: source.onHand,
    beforeDestination,
    afterDestination: destination.onHand,
    token: input.token,
    lpId: parent.id,
    relatedRecord: childId,
    at,
  });
  child.history.unshift({
    transactionId,
    at,
    actor: input.actor,
    action: "PARTIAL_LP_MOVE",
    source: parent.locationId,
    destination: input.destination,
    quantity: input.quantity,
    reason: input.reason,
    reference: input.reference,
  });
  return { ok: true, message: `${input.quantity} moved on new child ${childId}.`, model, transactionId, lpId: childId };
}

export function createLicensePlate(
  current: InventoryModel,
  input: CommonInput & {
    source: string;
    sku: string;
    quantity: number;
    packaging: LicensePlate["packaging"];
    sourceShipment?: string;
  },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot create license plates.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  const model = clone(current);
  const bucket = model.balances.find((item) => item.sku === input.sku && item.locationId === input.source);
  if (!bucket) return { ok: false, message: "No authoritative stock bucket matches that SKU and source." };
  const unassociated = Math.max(0, bucket.onHand - plateCoverage(model, bucket).onHand);
  if (!Number.isFinite(input.quantity) || input.quantity <= 0 || input.quantity > unassociated) {
    return { ok: false, message: `Only ${unassociated} unassociated pieces are available for a new LP.` };
  }
  const at = timestamp(input.at);
  const lpId = nextId(model, "LP-NEW");
  model.licensePlates.push({
    id: lpId,
    sku: input.sku,
    originalQty: input.quantity,
    currentQty: input.quantity,
    packaging: input.packaging,
    locationId: input.source,
    status: "Available",
    physicalState: "Stored · newly labeled",
    sourceShipment: input.sourceShipment ?? input.reference,
    originReference: input.reference,
    createdAt: at,
    history: [],
  });
  const transactionId = appendTransaction(model, {
    action: "LP_CREATED",
    actor: input.actor,
    sku: input.sku,
    source: input.source,
    destination: input.source,
    quantity: 0,
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource: bucket.onHand,
    afterSource: bucket.onHand,
    beforeDestination: bucket.onHand,
    afterDestination: bucket.onHand,
    token: input.token,
    lpId,
    relatedRecord: `Associated ${input.quantity} without changing stock`,
    at,
  });
  return { ok: true, message: `${lpId} created. Inventory quantity was unchanged.`, model, transactionId, lpId };
}

export function setLicensePlateHold(
  current: InventoryModel,
  input: CommonInput & { lpId: string; hold: boolean },
): EngineResult {
  const permission = denied(input.authorized, "Inventory hold control requires manager authorization.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  const model = clone(current);
  const lp = model.licensePlates.find((item) => item.id === input.lpId);
  if (!lp) return { ok: false, message: "License plate not found." };
  if (input.hold && lp.status === "Held") return { ok: false, message: "This LP is already held." };
  if (!input.hold && lp.status !== "Held") return { ok: false, message: "This LP is not held." };
  const bucket = bucketFor(model, lp.sku, lp.locationId);
  if (input.hold && availableQuantity(bucket) < lp.currentQty) {
    return { ok: false, message: "Reserved or picked stock prevents a full-LP hold." };
  }
  const before = bucket.held;
  bucket.held += input.hold ? lp.currentQty : -lp.currentQty;
  lp.status = input.hold ? "Held" : "Available";
  lp.physicalState = input.hold ? "Quarantined" : "Stored";
  const transactionId = appendTransaction(model, {
    action: input.hold ? "HOLD" : "RELEASE",
    actor: input.actor,
    sku: lp.sku,
    source: lp.locationId,
    destination: lp.locationId,
    quantity: lp.currentQty,
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource: before,
    afterSource: bucket.held,
    beforeDestination: before,
    afterDestination: bucket.held,
    token: input.token,
    lpId: lp.id,
    relatedRecord: input.reference,
    at: input.at,
  });
  return { ok: true, message: `${lp.id} ${input.hold ? "placed on hold" : "released"}.`, model, transactionId, lpId: lp.id };
}

export function adjustInventory(
  current: InventoryModel,
  input: CommonInput & { sku: string; locationId: string; delta: number },
): EngineResult {
  const permission = denied(input.authorized, "Inventory adjustment requires controller or owner authorization.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  if (!Number.isFinite(input.delta) || input.delta === 0) return { ok: false, message: "Adjustment cannot be zero." };
  const model = clone(current);
  const bucket = bucketFor(model, input.sku, input.locationId);
  if (bucket.onHand + input.delta < bucket.reserved + bucket.held + bucket.picked) {
    return { ok: false, message: "Adjustment would make committed stock exceed on-hand quantity." };
  }
  const issue = coverageIssue(model, bucket, bucket.onHand + input.delta);
  if (issue) return { ok: false, message: issue };
  const before = bucket.onHand;
  bucket.onHand += input.delta;
  bucket.lastMovement = timestamp(input.at);
  const transactionId = appendTransaction(model, {
    action: "ADJUSTMENT",
    actor: input.actor,
    sku: input.sku,
    source: input.locationId,
    destination: input.locationId,
    quantity: Math.abs(input.delta),
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource: before,
    afterSource: bucket.onHand,
    beforeDestination: before,
    afterDestination: bucket.onHand,
    token: input.token,
    relatedRecord: input.reference,
    at: input.at,
  });
  return { ok: true, message: `Adjustment posted: ${before} → ${bucket.onHand}.`, model, transactionId };
}

export function setPhysicalInventory(
  current: InventoryModel,
  input: CommonInput & { sku: string; locationId: string; actualQuantity: number },
): EngineResult {
  if (!Number.isInteger(input.actualQuantity) || input.actualQuantity < 0) {
    return { ok: false, message: "Enter a whole-piece physical quantity of zero or more." };
  }
  const bucket = current.balances.find((row) => row.sku === input.sku && row.locationId === input.locationId);
  if (!bucket) return { ok: false, message: "That SKU and location do not resolve to a stock bucket." };
  const delta = input.actualQuantity - bucket.onHand;
  if (delta === 0) return { ok: false, message: "Physical quantity already matches the recorded balance." };
  return adjustInventory(current, { ...input, delta });
}

export function bulkLicensePlateMove(
  current: InventoryModel,
  input: CommonInput & { lpIds: string[]; destination: string },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot move license plates.");
  if (permission) return permission;
  const ids = [...new Set(input.lpIds)];
  if (!ids.length) return { ok: false, message: "Add at least one license plate." };
  if (ids.length !== input.lpIds.length) return { ok: false, message: "A license plate was added more than once." };
  const plates = ids.map((id) => current.licensePlates.find((lp) => lp.id === id));
  if (plates.some((lp) => !lp)) return { ok: false, message: "One of the selected license plates was not found." };
  const sku = plates[0]!.sku;
  if (plates.some((lp) => lp!.sku !== sku)) return { ok: false, message: "Bulk Move accepts one part number at a time. Remove the mixed-SKU LP and continue." };
  let next = clone(current);
  let lastTransaction = "";
  for (const lp of plates as LicensePlate[]) {
    const moved = fullLicensePlateMove(next, {
      ...input,
      lpId: lp.id,
      token: `${input.token}:${lp.id}`,
      reason: input.reason || "Bulk LP move",
      reference: input.reference,
    });
    if (!moved.ok || !moved.model) return { ok: false, message: moved.message };
    next = moved.model;
    lastTransaction = moved.transactionId ?? lastTransaction;
  }
  return { ok: true, message: `${ids.length} LP${ids.length === 1 ? "" : "s"} moved · ${plates.reduce((sum, lp) => sum + lp!.currentQty, 0)} pcs.`, model: next, transactionId: lastTransaction };
}

export function loadTrailer(
  current: InventoryModel,
  input: CommonInput & { lpId: string; trailerId: string },
): EngineResult {
  const trailer = current.trailers.find((item) => item.id === input.trailerId);
  if (!trailer) return { ok: false, message: "Trailer manifest not found." };
  const moved = fullLicensePlateMove(current, {
    ...input,
    destination: trailer.locationId,
    action: "TRAILER_LOAD",
  });
  if (!moved.ok || !moved.model) return moved;
  const model = moved.model;
  const target = model.trailers.find((item) => item.id === input.trailerId)!;
  if (!target.lpIds.includes(input.lpId)) target.lpIds.push(input.lpId);
  target.status = "Loaded";
  return { ...moved, model, message: `${input.lpId} loaded to ${target.label}.` };
}

export function moveTrailer(
  current: InventoryModel,
  input: CommonInput & { trailerId: string; destination: string },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot move trailers.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  const destination = current.locations.find((item) => item.id === input.destination);
  if (!destination?.active) return { ok: false, message: "Choose an active trailer destination." };
  if (!["Receiving", "Dispatch"].includes(destination.type)) {
    return { ok: false, message: `${destination.id} is not a trailer-compatible receiving or dispatch location.` };
  }
  const model = clone(current);
  const trailer = model.trailers.find((item) => item.id === input.trailerId);
  if (!trailer) return { ok: false, message: "Trailer not found." };
  if (trailer.dockId) {
    return { ok: false, message: `${trailer.label} occupies ${trailer.dockId}. Release it in Dock Monitor before moving the trailer.` };
  }
  const source = trailer.yardLocationId;
  if (source === input.destination) return { ok: false, message: `${trailer.label} is already at ${input.destination}.` };
  const at = timestamp(input.at);
  const remaining = trailer.lpIds.filter((id) => !trailer.receivedLpIds.includes(id)).length;
  trailer.yardLocationId = input.destination;
  trailer.status = remaining > 0 ? "Loaded" : "Available";
  trailer.history.unshift({
    at,
    actor: input.actor,
    action: "MOVE",
    source,
    destination: input.destination,
    status: trailer.status,
    note: `${remaining} manifest LP${remaining === 1 ? "" : "s"} remained in trailer custody.`,
  });
  model.processedTokens.push(input.token);
  return {
    ok: true,
    message: `${trailer.label} moved from ${source} to ${input.destination}; ${remaining} manifest LP${remaining === 1 ? "" : "s"} stayed attached.`,
    model,
  };
}

export function dispatchTrailer(
  current: InventoryModel,
  input: CommonInput & { trailerId: string },
): EngineResult {
  const permission = denied(input.authorized, "Trailer dispatch requires manager authorization.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  const model = clone(current);
  const trailer = model.trailers.find((item) => item.id === input.trailerId);
  if (!trailer || !trailer.lpIds.length) return { ok: false, message: "No loaded LPs are available to dispatch." };
  if (trailer.status === "In transit") return { ok: false, message: "This trailer is already in transit." };
  const at = timestamp(input.at);
  let lastTransaction = "";
  for (const lpId of trailer.lpIds) {
    const lp = model.licensePlates.find((item) => item.id === lpId);
    if (!lp || lp.status !== "Loaded") continue;
    const bucket = bucketFor(model, lp.sku, trailer.locationId);
    if (bucket.onHand < lp.currentQty) return { ok: false, message: `${lp.id} does not reconcile to the trailer bucket.` };
    const beforeOnHand = bucket.onHand;
    const beforeTransit = bucket.inTransit;
    bucket.onHand -= lp.currentQty;
    bucket.inTransit += lp.currentQty;
    lp.status = "In transit";
    lp.physicalState = "Sealed on dispatched trailer";
    lastTransaction = appendTransaction(model, {
      action: "TRAILER_DISPATCH",
      actor: input.actor,
      sku: lp.sku,
      source: trailer.locationId,
      destination: `IN-TRANSIT:${trailer.destination}`,
      quantity: lp.currentQty,
      unit: "pcs",
      reason: input.reason,
      reference: trailer.shipmentRef,
      beforeSource: beforeOnHand,
      afterSource: bucket.onHand,
      beforeDestination: beforeTransit,
      afterDestination: bucket.inTransit,
      token: `${input.token}:${lp.id}`,
      lpId: lp.id,
      relatedRecord: trailer.id,
      at,
    });
  }
  model.processedTokens.push(input.token);
  const source = trailer.yardLocationId;
  trailer.status = "In transit";
  trailer.dispatchedAt = at;
  trailer.yardLocationId = `IN-TRANSIT:${trailer.destination}`;
  trailer.history.unshift({
    at,
    actor: input.actor,
    action: "MOVE",
    source,
    destination: trailer.yardLocationId,
    status: trailer.status,
    note: `${trailer.lpIds.length - trailer.receivedLpIds.length} manifest LPs dispatched with the trailer.`,
  });
  return { ok: true, message: `${trailer.label} dispatched between warehouses.`, model, transactionId: lastTransaction };
}

export function receiveTrailer(
  current: InventoryModel,
  input: CommonInput & { trailerId: string; lpIds: string[]; destination: string },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot receive trailer inventory.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  if (!input.lpIds.length) return { ok: false, message: "Select at least one LP to receive." };
  const model = clone(current);
  const trailer = model.trailers.find((item) => item.id === input.trailerId);
  if (!trailer || !["In transit", "Part received", "At dock", "Unloading"].includes(trailer.status)) {
    return { ok: false, message: "Trailer is not checked in or available for unloading." };
  }
  const at = timestamp(input.at);
  let lastTransaction = "";
  for (const lpId of input.lpIds) {
    const lp = model.licensePlates.find((item) => item.id === lpId && item.locationId === trailer.locationId);
    if (!lp || lp.status !== "In transit") return { ok: false, message: `${lpId} is not outstanding on this trailer.` };
    const issue = destinationIssue(model, lp.sku, input.destination, lp.currentQty);
    if (issue) return { ok: false, message: issue };
    const source = bucketFor(model, lp.sku, trailer.locationId);
    const destination = bucketFor(model, lp.sku, input.destination);
    if (source.inTransit < lp.currentQty) return { ok: false, message: `${lp.id} exceeds the in-transit bucket.` };
    const beforeSource = source.inTransit;
    const beforeDestination = destination.onHand;
    source.inTransit -= lp.currentQty;
    destination.onHand += lp.currentQty;
    source.lastMovement = destination.lastMovement = at;
    lp.locationId = input.destination;
    lp.status = "Received";
    lp.physicalState = "Received · awaiting putaway";
    lastTransaction = appendTransaction(model, {
      action: "TRAILER_RECEIPT",
      actor: input.actor,
      sku: lp.sku,
      source: trailer.locationId,
      destination: input.destination,
      quantity: lp.currentQty,
      unit: "pcs",
      reason: input.reason,
      reference: trailer.shipmentRef,
      beforeSource,
      afterSource: source.inTransit,
      beforeDestination,
      afterDestination: destination.onHand,
      token: `${input.token}:${lp.id}`,
      lpId: lp.id,
      relatedRecord: trailer.id,
      at,
    });
    trailer.receivedLpIds.push(lp.id);
  }
  model.processedTokens.push(input.token);
  trailer.status = trailer.receivedLpIds.length === trailer.lpIds.length ? "Received" : "Part received";
  return {
    ok: true,
    message: `${input.lpIds.length} LP${input.lpIds.length === 1 ? "" : "s"} received; ${trailer.lpIds.length - trailer.receivedLpIds.length} remain on trailer.`,
    model,
    transactionId: lastTransaction,
  };
}

export function postBucketTransfer(
  current: InventoryModel,
  input: CommonInput & {
    sku: string;
    source: string;
    destination: string;
    quantity: number;
    action: MovementAction;
    allowReserved?: boolean;
    overrideCompatibility?: boolean;
  },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot post this inventory transaction.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) return { ok: false, message: "Quantity must be greater than zero." };
  const model = clone(current);
  const issue = destinationIssue(model, input.sku, input.destination, input.quantity, input.overrideCompatibility);
  if (issue) return { ok: false, message: issue };
  const source = model.balances.find((item) => item.sku === input.sku && item.locationId === input.source);
  if (!source) return { ok: false, message: "Source stock bucket was not found." };
  const isCustodyRelease = ["ROUTE_DROP", "ROUTE_RETURN", "AUTHORIZED_OVERRIDE"].includes(input.action);
  const available = isCustodyRelease
    ? Math.min(source.onHand, source.picked)
    : input.allowReserved ? source.onHand - source.held - source.picked : availableQuantity(source);
  if (available < input.quantity) return { ok: false, message: `Only ${Math.max(0, available)} pieces can be moved.` };
  const destination = bucketFor(model, input.sku, input.destination);
  if (source !== destination) {
    const custodyIssue = coverageIssue(model, source, source.onHand - input.quantity);
    if (custodyIssue) return { ok: false, message: custodyIssue };
  }
  const beforeSource = source.onHand;
  const beforeDestination = destination.onHand;
  source.onHand -= input.quantity;
  destination.onHand += input.quantity;
  if (input.action === "PICK") {
    source.reserved = Math.max(0, source.reserved - input.quantity);
    destination.picked += input.quantity;
  } else if (input.action === "ROUTE_PICK") {
    destination.picked += input.quantity;
  } else if (isCustodyRelease) {
    source.picked -= input.quantity;
  }
  const at = timestamp(input.at);
  source.lastMovement = destination.lastMovement = at;
  const transactionId = appendTransaction(model, {
    action: input.action,
    actor: input.actor,
    sku: input.sku,
    source: input.source,
    destination: input.destination,
    quantity: input.quantity,
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource,
    afterSource: source.onHand,
    beforeDestination,
    afterDestination: destination.onHand,
    token: input.token,
    relatedRecord: input.reference,
    at,
  });
  return { ok: true, message: "Inventory transaction posted.", model, transactionId };
}

export function routePick(
  current: InventoryModel,
  input: CommonInput & { sku: string; source: string; custodyLocation: string; quantity: number },
): EngineResult {
  return postBucketTransfer(current, {
    ...input,
    destination: input.custodyLocation,
    action: "ROUTE_PICK",
  });
}

export function routeDrop(
  current: InventoryModel,
  input: CommonInput & { sku: string; custodyLocation: string; destination: string; quantity: number; overrideCompatibility?: boolean },
): EngineResult {
  return postBucketTransfer(current, {
    ...input,
    source: input.custodyLocation,
    action: input.overrideCompatibility ? "AUTHORIZED_OVERRIDE" : "ROUTE_DROP",
  });
}

export function routeReturn(
  current: InventoryModel,
  input: CommonInput & { sku: string; custodyLocation: string; destination: string; quantity: number },
): EngineResult {
  return postBucketTransfer(current, {
    ...input,
    source: input.custodyLocation,
    action: "ROUTE_RETURN",
  });
}

export function receiveExternal(
  current: InventoryModel,
  input: CommonInput & { sku: string; destination: string; quantity: number; heldQuantity?: number },
): EngineResult {
  const permission = denied(input.authorized, "This role cannot post receipts.");
  if (permission) return permission;
  const duplicate = duplicateIssue(current, input.token);
  if (duplicate) return { ok: false, message: duplicate };
  if (input.quantity <= 0) return { ok: false, message: "Receipt quantity must be greater than zero." };
  const model = clone(current);
  const issue = destinationIssue(model, input.sku, input.destination, input.quantity);
  if (issue) return { ok: false, message: issue };
  const destination = bucketFor(model, input.sku, input.destination);
  const before = destination.onHand;
  destination.onHand += input.quantity;
  destination.held += Math.max(0, Math.min(input.heldQuantity ?? 0, input.quantity));
  destination.lastMovement = timestamp(input.at);
  const transactionId = appendTransaction(model, {
    action: "RECEIPT",
    actor: input.actor,
    sku: input.sku,
    source: "SUPPLIER",
    destination: input.destination,
    quantity: input.quantity,
    unit: "pcs",
    reason: input.reason,
    reference: input.reference,
    beforeSource: 0,
    afterSource: 0,
    beforeDestination: before,
    afterDestination: destination.onHand,
    token: input.token,
    relatedRecord: input.reference,
    at: input.at,
  });
  return { ok: true, message: "Receipt posted.", model, transactionId };
}

export function reconcileInventory(model: InventoryModel) {
  const errors: string[] = [];
  for (const bucket of model.balances) {
    if ([bucket.onHand, bucket.reserved, bucket.held, bucket.picked, bucket.inTransit].some((value) => value < 0)) {
      errors.push(`${bucket.sku}@${bucket.locationId} has a negative quantity.`);
    }
    if (bucket.reserved + bucket.held + bucket.picked > bucket.onHand) {
      errors.push(`${bucket.sku}@${bucket.locationId} commitments exceed on-hand.`);
    }
    const covered = plateCoverage(model, bucket);
    if (covered.onHand > bucket.onHand) {
      errors.push(`${bucket.sku} at ${bucket.locationId}: LPs claim ${covered.onHand} pcs but only ${bucket.onHand} pcs are on hand.`);
    }
    if (covered.inTransit > bucket.inTransit) {
      errors.push(`${bucket.sku} at ${bucket.locationId}: LPs claim ${covered.inTransit} pcs but only ${bucket.inTransit} pcs are in transit.`);
    }
  }
  for (const lp of model.licensePlates) {
    const bucket = model.balances.find((item) => item.sku === lp.sku && item.locationId === lp.locationId);
    if (!bucket) errors.push(`${lp.id} has no matching bucket.`);
    if (lp.currentQty < 0 || lp.currentQty > lp.originalQty) errors.push(`${lp.id} quantity lineage is invalid.`);
  }
  const bySku = new Map<string, number>();
  for (const bucket of model.balances) {
    bySku.set(bucket.sku, (bySku.get(bucket.sku) ?? 0) + networkQuantity(bucket));
  }
  return { ok: errors.length === 0, errors, networkTotals: Object.fromEntries(bySku) };
}
