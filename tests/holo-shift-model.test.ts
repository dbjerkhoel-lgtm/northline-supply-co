import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialBalances, initialDocks, initialLicensePlates, initialReplenishmentOrders, initialTrailers } from '../app/demo-data';
import { getHoloShiftSnapshot, HOLO_SHIFT_EVENTS, HOLO_SHIFT_VIEWS, HOLO_SHIFT_ZONES } from '../app/holo-shift-model';
import { waypointForZone } from '../app/holo-floor-renderer';

test('public shift replay conserves seeded stock without changing warehouse records', () => {
  const before = structuredClone(initialBalances);
  const seedTotal = before.reduce((total, bucket) => total + bucket.onHand + bucket.inTransit, 0);
  for (let step = 0; step <= 100; step++) {
    const frame = getHoloShiftSnapshot(step / 100);
    assert.equal(frame.currentPieces, seedTotal);
    assert.equal(frame.reconciliationVariance, 0);
    assert.ok(frame.zones.every(zone => zone.currentPieces >= 0));
  }
  const end = getHoloShiftSnapshot(1);
  assert.equal(end.completedMoves, HOLO_SHIFT_EVENTS.length);
  assert.ok(end.inboundLPs > 0);
  assert.ok(end.events.some(event => event.kind === 'outbound-staging' && event.movedPieces > 0));
  assert.deepEqual(initialBalances, before);
});

test('replay timeline references existing trailer, LP, dock and route order records', () => {
  for (const [index, event] of HOLO_SHIFT_EVENTS.entries()) {
    assert.equal(event.start, index === 0 ? 0 : HOLO_SHIFT_EVENTS[index - 1].end);
    assert.ok(event.end > event.start && event.quantity > 0);
    if (event.kind === 'inbound') {
      assert.ok(initialTrailers.some(trailer => trailer.id === event.recordId && trailer.lpIds.includes(event.lpId!)));
      assert.ok(initialLicensePlates.some(lp => lp.id === event.lpId && lp.sku === event.sku));
      assert.ok(initialDocks.some(dock => dock.id === event.dockId));
    } else {
      assert.ok(initialReplenishmentOrders.some(order => order.id === event.recordId && order.sku === event.sku));
    }
  }
});

test('three hologram views have distinct baseline stock, location sets and layouts', () => {
  assert.deepEqual(HOLO_SHIFT_VIEWS.map(view => view.id), ['D01', 'D02', 'D03']);
  const frames = HOLO_SHIFT_VIEWS.map(view => getHoloShiftSnapshot(0, view.id));
  assert.equal(new Set(frames.map(frame => frame.trackedBaselinePieces)).size, 3);
  assert.equal(new Set(frames.map(frame => JSON.stringify(frame.viewZones.map(zone => [zone.id, zone.x, zone.y])))).size, 3);
  for (const frame of frames) {
    assert.equal(frame.viewZones.length, frame.selectedView.zoneIds.length);
    assert.ok(frame.viewZones.every(zone => HOLO_SHIFT_ZONES.some(baseline => baseline.id === zone.id && baseline.baselinePieces === zone.baselinePieces)));
    assert.ok(frame.viewZones.every(zone => zone.x >= 0 && zone.x <= 1 && zone.y >= 0 && zone.y <= 1));
    assert.ok(frame.selectedView.focusZoneIds.every(id => frame.selectedView.zoneIds.includes(id)));
    assert.equal(new Set(frame.viewZones.flatMap(zone => zone.locationIds)).size, frame.trackedLocationCount);
    for (const zone of frame.viewZones) assert.deepEqual({ x: zone.x, y: zone.y }, waypointForZone(zone.id, frame.selectedView.id));
  }
});

test('view reconciliation includes boundary crossings while retaining the full nine-move replay', () => {
  assert.equal(HOLO_SHIFT_EVENTS.length, 9);
  for (const view of HOLO_SHIFT_VIEWS) {
    for (let step = 0; step <= 100; step++) {
      const frame = getHoloShiftSnapshot(step / 100, view.id);
      const ids = new Set(view.zoneIds);
      const expectedFromEvents = frame.trackedBaselinePieces + frame.events.reduce((delta, event) => delta
        + (ids.has(event.toZoneId) ? event.movedPieces : 0)
        - (ids.has(event.fromZoneId) ? event.movedPieces : 0), 0);
      assert.equal(frame.events.length, 9);
      assert.equal(frame.reconciliationVariance, 0);
      assert.equal(frame.trackedCurrentPieces, expectedFromEvents);
      assert.equal(frame.trackedExpectedPieces, expectedFromEvents);
      assert.equal(frame.trackedReconciliationVariance, 0);
      assert.ok(frame.viewZones.every(zone => zone.currentPieces >= 0));
      assert.ok(frame.viewEvents.every(event => ids.has(event.fromZoneId) || ids.has(event.toZoneId)));
    }
  }
  const last = HOLO_SHIFT_VIEWS.map(view => getHoloShiftSnapshot(1, view.id));
  assert.ok(last.some(frame => frame.trackedCurrentPieces !== frame.trackedBaselinePieces));
});

test('view selection cannot mutate seed records or change the global replay', () => {
  const before = structuredClone({ initialBalances, initialDocks, initialLicensePlates, initialReplenishmentOrders, initialTrailers });
  const global = getHoloShiftSnapshot(.8, 'D01');
  for (const view of HOLO_SHIFT_VIEWS) {
    const frame = getHoloShiftSnapshot(.8, view.id);
    assert.deepEqual(frame.zones, global.zones);
    assert.deepEqual(frame.events, global.events);
    assert.equal(frame.currentPieces, global.currentPieces);
  }
  assert.deepEqual({ initialBalances, initialDocks, initialLicensePlates, initialReplenishmentOrders, initialTrailers }, before);
});
