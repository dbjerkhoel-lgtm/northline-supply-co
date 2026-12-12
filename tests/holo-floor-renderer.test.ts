import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getHoloFloorGeometry, routeHoloFloor, waypointForZone, type FloorObstacle, type FloorPoint, type HoloFloorViewId } from '../app/holo-floor-renderer';
import { HOLO_SHIFT_EVENTS } from '../app/holo-shift-model';

const views: HoloFloorViewId[] = ['D01', 'D02', 'D03'];
const epsilon = .000001;
function crossesRack(from: FloorPoint, to: FloorPoint, box: FloorObstacle) {
  if (Math.abs(from.x - to.x) < epsilon) return from.x > box.x + epsilon && from.x < box.x + box.width - epsilon && Math.max(from.y, to.y) > box.y + epsilon && Math.min(from.y, to.y) < box.y + box.depth - epsilon;
  return from.y > box.y + epsilon && from.y < box.y + box.depth - epsilon && Math.max(from.x, to.x) > box.x + epsilon && Math.min(from.x, to.x) < box.x + box.width - epsilon;
}

test('all three warehouse lenses have distinct rack layouts and open zone waypoints', () => {
  const layouts = new Set<string>();
  for (const view of views) {
    const geometry = getHoloFloorGeometry(view);
    layouts.add(JSON.stringify(geometry.obstacles));
    assert.equal(Object.keys(geometry.waypoints).length, 12);
    for (const [id, point] of Object.entries(geometry.waypoints)) {
      assert.ok(point.x > 0 && point.x < 1 && point.y > 0 && point.y < 1, `${view} ${id} in floor`);
      for (const box of geometry.obstacles) assert.ok(!(point.x > box.x && point.x < box.x + box.width && point.y > box.y && point.y < box.y + box.depth), `${view} ${id} outside ${box.id}`);
    }
  }
  assert.equal(layouts.size, 3);
});

test('each replay event follows continuous aisle segments in every warehouse lens', () => {
  for (const view of views) {
    const geometry = getHoloFloorGeometry(view);
    const distinct = new Set<string>();
    for (const [index, event] of HOLO_SHIFT_EVENTS.entries()) {
      const source = waypointForZone(event.fromZoneId, view)!;
      const destination = waypointForZone(event.toZoneId, view)!;
      assert.ok(source && destination);
      const route = routeHoloFloor(source, destination, view, index);
      assert.ok(route.length >= 2, `${view} ${event.id} has a complete route`);
      assert.deepEqual(route[0], source);
      assert.deepEqual(route.at(-1), destination);
      distinct.add(JSON.stringify(route));
      for (let step = 1; step < route.length; step++) {
        const previous = route[step - 1], current = route[step];
        assert.ok(Math.abs(previous.x - current.x) < epsilon || Math.abs(previous.y - current.y) < epsilon, `${view} ${event.id} uses an orthogonal aisle`);
        for (const box of geometry.obstacles) assert.equal(crossesRack(previous, current, box), false, `${view} ${event.id} stays outside ${box.id}`);
      }
    }
    assert.ok(distinct.size >= 6, `${view} has varied work across multiple aisles and service crossings`);
  }
});

test('repeated trailer receipts use separate clear dock-apron crossings', () => {
  for (const view of views) {
    const source = waypointForZone('trailers', view)!;
    const destination = waypointForZone('receiving', view)!;
    const first = routeHoloFloor(source, destination, view, 0);
    const second = routeHoloFloor(source, destination, view, 1);
    assert.notDeepEqual(first, second);
    assert.deepEqual(first.at(-1), destination);
    assert.deepEqual(second.at(-1), destination);
  }
});
