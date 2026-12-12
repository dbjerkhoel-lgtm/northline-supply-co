import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initialBalances, initialDocks, initialLicensePlates, initialReplenishmentOrders, initialTrailers } from '../app/demo-data';
import { getHoloShiftSnapshot, HOLO_SHIFT_EVENTS } from '../app/holo-shift-model';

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
