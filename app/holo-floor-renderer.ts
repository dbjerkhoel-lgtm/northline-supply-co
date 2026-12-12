export type FloorPoint = { x: number; y: number };
type ScreenPoint = [number, number];

const rackRows = [0.23, 0.40, 0.57];
const lanes = [0.27, 0.45, 0.63];
const rackInk = '#62c2ed';
const a = (color: string, alpha: number) => `${color}${Math.round(255 * alpha).toString(16).padStart(2, '0')}`;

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
};

export function drawHoloFloor(ctx: CanvasRenderingContext2D, width: number, height: number, frame: Frame) {
  const project = floorProjection(width, height);
  const { source, destination, accent, locked } = frame;
  const fine = width < 450 ? 0.75 : 0.9;
  const line = (points: ScreenPoint[], stroke: string, size = fine) => {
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
    const on = frame.dock === i;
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
  for (const [i, y] of lanes.entries()) {
    ctx.setLineDash([3,6]);
    line([project(0.08,y), project(0.91,y)], i === frame.lane ? '#588da3' : '#315168');
    ctx.setLineDash([]);
  }
  for (const [row,y] of rackRows.entries()) {
    for (const [col,x] of [0.17,0.35,0.53,0.71].entries()) {
      const w = 0.125, d = 0.08, top = 0.075 + ((row+col)%3)*0.013;
      const back = y - 0.055;
      const hot = source && Math.abs(source.y-y) < 0.11 || destination && Math.abs(destination.y-y) < 0.11;
      const ink = hot ? '#71cee7' : rackInk;
      panel(rect(x,back,w,d), '#143849', '#35768b');
      panel([project(x+w,back),project(x+w,back+d),project(x+w,back+d,top),project(x+w,back,top)], '#19354f', a(ink,0.66));
      panel([project(x,back+d),project(x+w,back+d),project(x+w,back+d,top),project(x,back+d,top)], '#123249', a(ink,0.76));
      panel(rect(x,back,w,d,top), '#2a5775', a(ink,0.92));
      for (const f of [0.33,0.66]) {
        line([project(x,back+d,top*f),project(x+w,back+d,top*f)], a(ink,0.64));
        line([project(x+w*f,back+d),project(x+w*f,back+d,top)], a(ink,0.48));
        line([project(x+w*f,back,top),project(x+w*f,back+d,top)], a(ink,0.48));
      }
      line([project(x,back+d,top),project(x+w,back+d,top)], a(ink,0.95), 1.3);
    }
  }
  for (const x of [0.12, 0.28, 0.45, 0.62, 0.79]) {
    const y = 0.84;
    panel(rect(x,y,0.085,0.075), '#163747', '#4a91a5');
    line([project(x,y), project(x+0.085,y+0.075)], '#376278');
    line([project(x+0.085,y),project(x,y+0.075)], '#376278');
  }

  if (source && destination) {
    const spine = 0.075;
    const path = [source, { x:spine,y:source.y }, { x:spine,y:destination.y }, destination].map(p => project(p.x,p.y,0.015));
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
