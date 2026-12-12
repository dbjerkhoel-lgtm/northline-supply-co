export type FloorPoint = { x: number; y: number };
export type HoloFloorViewId = 'D01' | 'D02' | 'D03';
export type FloorObstacle = FloorPoint & { id: string; width: number; depth: number; height: number; kind: 'rack' | 'reserve' | 'packing' };
export type HoloFloorGeometry = { id: HoloFloorViewId; obstacles: FloorObstacle[]; waypoints: Record<string, FloorPoint>; serviceLanes: { x: number[]; y: number[] } };
type ScreenPoint = [number, number];

const rackInk = '#62c2ed';
const a = (color: string, alpha: number) => `${color}${Math.round(255 * alpha).toString(16).padStart(2, '0')}`;
const grid = (xs: number[], ys: number[], width: number, depth: number): FloorObstacle[] => ys.flatMap((y, row) => xs.map((x, col) => ({ id: `rack-${row}-${col}`, x, y, width, depth, height: .075 + ((row + col) % 3) * .013, kind: 'rack' as const })));

// Three schematic lenses of Warehouse A, not new operational locations or capacities.
const geometries: Record<HoloFloorViewId, HoloFloorGeometry> = {
  D01: {
    id: 'D01', obstacles: grid([.36, .56, .76], [.25, .45, .65], .11, .105),
    serviceLanes: { x: [.075, .30, .515, .715, .94], y: [.13, .405, .605, .82, .92] },
    waypoints: {
      receiving: { x: .19, y: .115 }, hold: { x: .17, y: .42 },
      'aisle-a': { x: .33, y: .34 }, 'aisle-b': { x: .53, y: .54 }, 'aisle-c': { x: .73, y: .74 },
      bulk: { x: .40, y: .82 }, picking: { x: .92, y: .65 }, packing: { x: .92, y: .47 }, dispatch: { x: .89, y: .86 },
      custody: { x: .66, y: .86 }, 'warehouse-b': { x: .20, y: .90 }, trailers: { x: .06, y: .16 },
    },
  },
  D02: {
    id: 'D02', obstacles: [...grid([.17, .37, .57, .77], [.205, .385, .565], .11, .08), ...[.20, .35, .50, .65].map((x, i) => ({ id: `reserve-${i}`, x, y: .77, width: .10, depth: .08, height: .028, kind: 'reserve' as const }))],
    serviceLanes: { x: [.075, .325, .525, .725, .94], y: [.13, .325, .505, .695, .91] },
    waypoints: {
      receiving: { x: .19, y: .12 }, hold: { x: .06, y: .46 },
      'aisle-a': { x: .225, y: .325 }, 'aisle-b': { x: .425, y: .505 }, 'aisle-c': { x: .625, y: .695 },
      bulk: { x: .39, y: .72 }, picking: { x: .94, y: .56 }, packing: { x: .91, y: .80 }, dispatch: { x: .90, y: .93 },
      custody: { x: .65, y: .92 }, 'warehouse-b': { x: .17, y: .91 }, trailers: { x: .06, y: .13 },
    },
  },
  D03: {
    id: 'D03', obstacles: [...grid([.15, .35, .55], [.24, .41], .11, .07), { id: 'packing-bench', x: .79, y: .30, width: .12, depth: .14, height: .048, kind: 'packing' }, ...[.21, .39, .57].map((x, i) => ({ id: `dispatch-stage-${i}`, x, y: .69, width: .115, depth: .08, height: .025, kind: 'reserve' as const }))],
    serviceLanes: { x: [.075, .30, .50, .735, .95], y: [.13, .355, .535, .62, .83, .93] },
    waypoints: {
      receiving: { x: .19, y: .13 }, hold: { x: .07, y: .44 },
      'aisle-a': { x: .205, y: .355 }, 'aisle-b': { x: .405, y: .535 }, 'aisle-c': { x: .605, y: .54 },
      bulk: { x: .11, y: .68 }, picking: { x: .65, y: .535 }, packing: { x: .75, y: .38 }, dispatch: { x: .85, y: .13 },
      custody: { x: .74, y: .80 }, 'warehouse-b': { x: .20, y: .89 }, trailers: { x: .06, y: .13 },
    },
  },
};
export function getHoloFloorGeometry(viewId: HoloFloorViewId = 'D01'): HoloFloorGeometry { return geometries[viewId]; }
export function waypointForZone(zoneId: string | undefined, viewId: HoloFloorViewId = 'D01'): FloorPoint | undefined { return zoneId ? geometries[viewId].waypoints[zoneId] : undefined; }

const routeCache = new Map<string, FloorPoint[]>();
const clearance = .012, epsilon = .000001;
const inside = (p: FloorPoint, box: FloorObstacle, margin = 0) => p.x > box.x - margin + epsilon && p.x < box.x + box.width + margin - epsilon && p.y > box.y - margin + epsilon && p.y < box.y + box.depth + margin - epsilon;
const segmentClear = (from: FloorPoint, to: FloorPoint, obstacles: FloorObstacle[]) => {
  if (Math.abs(from.x - to.x) > epsilon && Math.abs(from.y - to.y) > epsilon) return false;
  return obstacles.every(box => {
    if (inside(from, box, clearance) || inside(to, box, clearance)) return false;
    if (Math.abs(from.x - to.x) < epsilon) return from.x <= box.x - clearance + epsilon || from.x >= box.x + box.width + clearance - epsilon || Math.max(from.y, to.y) <= box.y - clearance + epsilon || Math.min(from.y, to.y) >= box.y + box.depth + clearance - epsilon;
    return from.y <= box.y - clearance + epsilon || from.y >= box.y + box.depth + clearance - epsilon || Math.max(from.x, to.x) <= box.x - clearance + epsilon || Math.min(from.x, to.x) >= box.x + box.width + clearance - epsilon;
  });
};
const compact = (points: FloorPoint[]): FloorPoint[] => points.filter((p, index) => {
  if (index > 0 && Math.hypot(p.x - points[index - 1].x, p.y - points[index - 1].y) < epsilon) return false;
  if (!index || index === points.length - 1) return true;
  const before = points[index - 1], after = points[index + 1];
  return !(Math.abs(before.x - p.x) < epsilon && Math.abs(after.x - p.x) < epsilon || Math.abs(before.y - p.y) < epsilon && Math.abs(after.y - p.y) < epsilon);
});
function aislePath(source: FloorPoint, destination: FloorPoint, geometry: HoloFloorGeometry, variant: number): FloorPoint[] {
  const { obstacles, serviceLanes } = geometry;
  const coords = (values: number[]) => [...new Set(values.map(value => Number(value.toFixed(6))))].sort((one, two) => one - two);
  const xs = coords([.035, .965, source.x, destination.x, ...serviceLanes.x, ...obstacles.flatMap(box => [box.x - clearance, box.x + box.width + clearance])]);
  const ys = coords([.065, .95, source.y, destination.y, ...serviceLanes.y, ...obstacles.flatMap(box => [box.y - clearance, box.y + box.depth + clearance])]);
  const points = ys.flatMap(y => xs.map(x => ({ x, y })));
  const open = points.map(p => obstacles.every(box => !inside(p, box, clearance)));
  const start = points.findIndex(p => Math.abs(p.x - source.x) < epsilon && Math.abs(p.y - source.y) < epsilon);
  const end = points.findIndex(p => Math.abs(p.x - destination.x) < epsilon && Math.abs(p.y - destination.y) < epsilon);
  if (start < 0 || end < 0 || !open[start] || !open[end]) return [source];
  const distance = points.map(() => Infinity), previous = points.map(() => -1), visited = points.map(() => false);
  distance[start] = 0;
  const preferredY = serviceLanes.y[variant % serviceLanes.y.length];
  for (let iteration = 0; iteration < points.length; iteration++) {
    let current = -1;
    for (let i = 0; i < points.length; i++) if (!visited[i] && open[i] && (current < 0 || distance[i] < distance[current])) current = i;
    if (current < 0 || !Number.isFinite(distance[current])) break;
    if (current === end) {
      const path: FloorPoint[] = [];
      for (let at = current; at >= 0; at = previous[at]) path.unshift(points[at]);
      return compact(path);
    }
    visited[current] = true;
    const col = current % xs.length, row = Math.floor(current / xs.length);
    const neighbors = [col ? current - 1 : -1, col < xs.length - 1 ? current + 1 : -1, row ? current - xs.length : -1, row < ys.length - 1 ? current + xs.length : -1];
    for (const next of neighbors) {
      if (next < 0 || visited[next] || !open[next] || !segmentClear(points[current], points[next], obstacles)) continue;
      const p = points[current], q = points[next];
      const length = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
      const preference = Math.abs(p.y - q.y) < epsilon ? Math.abs(p.y - preferredY) * .10 : Math.abs(p.x - serviceLanes.x[variant % serviceLanes.x.length]) * .04;
      const cost = distance[current] + length * (1 + preference);
      if (cost < distance[next]) { distance[next] = cost; previous[next] = current; }
    }
  }
  return [source]; // Fail closed: never draw a fallback line through material.
}
export function routeHoloFloor(source: FloorPoint, destination: FloorPoint, viewId: HoloFloorViewId = 'D01', routeVariant = 0): FloorPoint[] {
  const variant = Math.abs(Math.trunc(routeVariant)) % 9;
  const cacheKey = `${viewId}:${source.x},${source.y}:${destination.x},${destination.y}:${variant}`;
  const cached = routeCache.get(cacheKey);
  if (cached) return cached;
  const geometry = geometries[viewId];
  // Repeated LP receipts use distinct dock-apron service crossings.
  const apron = source.y < .20 && destination.y < .20 && Math.abs(source.x - destination.x) > .07;
  const gate = { x: .11 + (variant % 3) * .035, y: variant % 2 ? .17 : .085 };
  const result = apron ? compact([...aislePath(source, gate, geometry, variant), ...aislePath(gate, destination, geometry, variant).slice(1)]) : aislePath(source, destination, geometry, variant);
  routeCache.set(cacheKey, result);
  return result;
}

export function floorProjection(width: number, height: number) {
  const span = Math.min(width / 1.32, height / 0.73);
  return (x: number, y: number, z = 0): ScreenPoint => [
    width * 0.49 + (x - 0.5) * span + (y - 0.5) * span * 0.32,
    height * 0.56 - (x - 0.5) * span * 0.21 + (y - 0.5) * span * 0.42 - z * span,
  ];
}

type Frame = {
  phase: number;
  routeProgress: number;
  source?: FloorPoint;
  destination?: FloorPoint;
  lane?: number;
  dock: number;
  locked: boolean;
  accent: string;
  pointer: FloorPoint;
  viewId?: HoloFloorViewId;
  routeVariant?: number;
  /** Only supplied by the opening sequence. Normal replay frames are fully built. */
  bootMs?: number;
};

export function drawHoloFloor(ctx: CanvasRenderingContext2D, width: number, height: number, frame: Frame) {
  const project = floorProjection(width, height);
  const { source, destination, accent, locked } = frame;
  const geometry = getHoloFloorGeometry(frame.viewId);
  const fine = width < 450 ? 0.75 : 0.9;
  const line = (points: ScreenPoint[], stroke: string, size = fine) => {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = size;
    ctx.stroke();
  };
  const panel = (points: ScreenPoint[], fill: string | CanvasGradient, stroke: string, size = fine) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = size;
    ctx.stroke();
  };
  const rect = (x: number, y: number, w: number, h: number, z = 0) => [project(x,y,z), project(x+w,y,z), project(x+w,y+h,z), project(x,y+h,z)];
  const node = (p: ScreenPoint, radius: number, color: string) => {
    ctx.beginPath();
    ctx.arc(...p, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };

  ctx.clearRect(0, 0, width, height);
  const fill = ctx.createLinearGradient(0, height * 0.3, 0, height * 0.9);
  fill.addColorStop(0, '#101e36');
  fill.addColorStop(1, '#102f45');
  for (const offset of [0.065, 0.042, 0.025]) {
    panel(rect(-offset, -offset, 1+2*offset, 1+2*offset, -offset*0.8), '#091522', '#224453');
  }
  panel(rect(0,0,1,1), fill, locked ? '#80f7d1' : '#63ccea', 1.4);
  for (let i = 1; i < 20; i++) {
    const t = i / 20;
    const ink = i % 5 === 0 ? '#285269' : '#203b51';
    line([project(t,0), project(t,1)], ink);
    line([project(0,t), project(1,t)], ink);
  }

  // Far wall and its three dock bays. Only the replay's active bay lights up.
  panel([project(0,0), project(1,0), project(1,0,0.16), project(0,0,0.16)], '#142940', '#4b96b6');
  for (const [i,x] of [0.13,0.46,0.79].entries()) {
    const on = frame.bootMs === undefined ? frame.dock === i : frame.bootMs >= 1260 + i * 120;
    const ink = on ? accent : '#40668a';
    panel([project(x,0,0.018), project(x+0.12,0,0.018), project(x+0.12,0,0.115), project(x,0,0.115)], on ? a(accent,0.21) : '#101f32', ink);
    const door = on ? 0.043 + 0.038 * Math.sin(Math.PI * frame.routeProgress) : 0.017;
    for (let z = door; z <= 0.113; z += 0.014) line([project(x,0,z), project(x+0.12,0,z)], ink);
    node(project(x+0.06,0,0.136), on ? 3 : 1.8, ink);
    line([project(x,0.025), project(x+0.12,0.025)], ink, 1.3);
  }
  line([project(0,0,0.16), project(1,0,0.16)], '#7ebedb', 1.3);
  for (const x of [0, 0.33, 0.66, 1]) line([project(x,0,0.16), project(x,0)], '#376688');

  const scan = frame.phase;
  if (!locked) {
    panel(rect(0,Math.max(0,scan - 0.06),1,Math.min(scan,0.06)), a('#6ad7fd',0.11), '#24465b');
    line([project(0,scan),project(1,scan)], '#55aed0', 1.1);
  }
  for (const [i, y] of geometry.serviceLanes.y.entries()) {
    ctx.setLineDash([3,6]);
    line([project(0.035,y), project(0.965,y)], i === frame.lane ? '#588da3' : '#315168');
    ctx.setLineDash([]);
  }
  for (const x of geometry.serviceLanes.x) {
    ctx.setLineDash([2,7]);
    line([project(x,.08), project(x,.95)], '#29495f');
    ctx.setLineDash([]);
  }
  // Routing and drawing use these same obstacle bounds, so illuminated work
  // follows an aisle face rather than cutting across a rack footprint.
  for (const [index, box] of geometry.obstacles.entries()) {
      const { x, y, width: w, depth: d } = box;
      const raised = frame.bootMs === undefined ? 1 : Math.min(1, (frame.bootMs - 420 - index * 75) / 255);
      if (raised <= 0) continue;
      const top = box.height * (1 - (1 - raised) ** 3);
      const hot = [source, destination].some(p => p && Math.hypot(p.x-(x+w/2), p.y-(y+d/2)) < .17);
      const ink = hot ? '#71cee7' : rackInk;
      panel(rect(x,y,w,d), '#143849', '#35768b');
      panel([project(x+w,y),project(x+w,y+d),project(x+w,y+d,top),project(x+w,y,top)], '#19354f', a(ink,0.66));
      panel([project(x,y+d),project(x+w,y+d),project(x+w,y+d,top),project(x,y+d,top)], '#123249', a(ink,0.76));
      panel(rect(x,y,w,d,top), box.kind === 'packing' ? '#3c526f' : '#2a5775', a(ink,0.92));
      if (box.kind === 'rack') {
      for (const f of [0.33,0.66]) {
        line([project(x,y+d,top*f),project(x+w,y+d,top*f)], a(ink,0.64));
        line([project(x+w*f,y+d),project(x+w*f,y+d,top)], a(ink,0.48));
        line([project(x+w*f,y,top),project(x+w*f,y+d,top)], a(ink,0.48));
      }
      } else {
        line([project(x,y,top),project(x+w,y+d,top)], '#75bed0');
        line([project(x+w,y,top),project(x,y+d,top)], '#75bed0');
      }
      line([project(x,y+d,top),project(x+w,y+d,top)], a(ink,0.95), 1.3);
  }

  if (source && destination) {
    const path = routeHoloFloor(source,destination,frame.viewId,frame.routeVariant).map(p => project(p.x,p.y,0.015));
    const lengths = path.slice(1).map((p,i) => Math.hypot(p[0]-path[i][0],p[1]-path[i][1]));
    let remaining = lengths.reduce((sum,length) => sum+length,0)*Math.max(0.035, frame.routeProgress);
    const trail: ScreenPoint[] = [path[0]];
    for (const [i,length] of lengths.entries()) {
      if (!length) continue;
      const t = Math.min(1, remaining/length);
      trail.push([path[i][0]+(path[i+1][0]-path[i][0])*t,path[i][1]+(path[i+1][1]-path[i][1])*t]);
      if (t < 1) break;
      remaining -= length;
    }
    ctx.setLineDash([3,5]);
    line(path, a(accent,0.48), 1.3);
    ctx.setLineDash([]);
    line(trail, a(accent,0.16), 9);
    line(trail, a(accent,0.34), 5);
    line(trail, accent, 2);
    node(path[0], 3, accent);
    const lead = trail[trail.length-1];
    node(lead, 5.5, a(accent,0.18));
    node(lead, 2.8, '#e8feff');
    node(path[path.length-1], 3, accent);
  }

  const cross = project(frame.pointer.x, frame.pointer.y);
  if (locked) {
    const radius = 8 + Math.min(1, frame.routeProgress) * width * 0.28;
    ctx.beginPath(); ctx.ellipse(...project(0.5,0.55),radius,radius * 0.32,-0.2,0,Math.PI*2);
    ctx.strokeStyle = a('#87ffd1',Math.max(0.05,0.5-frame.routeProgress*0.45)); ctx.lineWidth=1.3; ctx.stroke();
  } else {
    line([[cross[0]-7,cross[1]],[cross[0]+7,cross[1]]], '#9dc6d7');
    line([[cross[0],cross[1]-7],[cross[0],cross[1]+7]], '#9dc6d7');
  }
}
