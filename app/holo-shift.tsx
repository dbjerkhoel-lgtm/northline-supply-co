"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { getHoloShiftSnapshot, HOLO_SHIFT_EVENTS, HOLO_SHIFT_VIEWS, type HoloShiftViewId } from './holo-shift-model';
import { drawHoloFloor, floorProjection, waypointForZone } from './holo-floor-renderer';

const cycleMs = 22_000;
const reconcileAt = 0.83;
const format = new Intl.NumberFormat('en-US');
const tone = { inbound: '#64dcff', pick: '#b8a0ff', drop: '#b8a0ff', 'outbound-staging': '#72efc9' };

function placeTags(viewId: HoloShiftViewId, width: number, height: number, compact: boolean) {
  const project = floorProjection(width, height);
  const view = HOLO_SHIFT_VIEWS.find(item => item.id === viewId)!;
  const tagWidth = compact ? 96 : 125;
  const tagHeight = compact ? 34 : 43;
  const top = compact ? 84 : 124;
  const placed: { id: string; left: number; top: number; width: number; height: number }[] = [];
  for (const id of view.focusZoneIds) {
    const point = waypointForZone(id, viewId);
    if (!point) continue;
    const [x, y] = project(point.x, point.y, 0.14);
    let nearest: { left: number; top: number; distance: number } | undefined;
    for (let cy = top; cy + tagHeight <= height - 26; cy += 8) {
      for (let cx = 6; cx + tagWidth <= width - 6; cx += 8) {
        const distance = (cx + tagWidth / 2 - x) ** 2 + (cy + tagHeight / 2 - y) ** 2;
        if (nearest && distance >= nearest.distance) continue;
        const overlaps = placed.some(tag => cx < tag.left + tagWidth + 6 && cx + tagWidth + 6 > tag.left
          && cy < tag.top + tagHeight + 6 && cy + tagHeight + 6 > tag.top);
        if (!overlaps) nearest = { left: cx, top: cy, distance };
      }
    }
    if (nearest) placed.push({ id, left: nearest.left, top: nearest.top, width: tagWidth, height: tagHeight });
  }
  return placed;
}

export function HoloShift() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0.5, y: 0.5 });
  const scrollScan = useRef(0);
  const elapsed = useRef(0);
  const [time, setTime] = useState(0);
  const [viewId, setViewId] = useState<HoloShiftViewId>('D01');
  const [playing, setPlaying] = useState(() => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [reduce, setReduce] = useState(false);
  const [size, setSize] = useState({ width: 640, height: 340, compact: false });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReduce(media.matches);
      if (media.matches) setPlaying(false);
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = () => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      const dpi = Math.min(window.devicePixelRatio || 1, 1.5);
      el.width = Math.round(width * dpi);
      el.height = Math.round(height * dpi);
      el.getContext('2d')?.setTransform(dpi, 0, 0, dpi, 0, 0);
      setSize({ width, height, compact: window.matchMedia('(max-width: 730px)').matches });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    const element = stage.current;
    if (!ctx || !element) return;
    let visible = true;
    let last = 0;
    let lastReadout = -1;
    let request = 0;

    const paint = (now: number) => {
      if (last && now - last < 32) return;
      if (last && playing && visible && !document.hidden) elapsed.current = (elapsed.current + Math.min(now - last, 150)) % cycleMs;
      last = now;
      const t = elapsed.current / cycleMs;
      const op = Math.min(1, t / reconcileAt);
      const routeVariant = HOLO_SHIFT_EVENTS.findIndex(item => op >= item.start && op < item.end);
      const event = HOLO_SHIFT_EVENTS[routeVariant];
      const locked = t >= reconcileAt;
      const routeProgress = locked ? (t - reconcileAt) / (1 - reconcileAt) : event ? (op - event.start) / (event.end - event.start) : 0;
      drawHoloFloor(ctx, size.width, size.height, {
        phase: (t * 3.5 + pointer.current.y * 0.22 + scrollScan.current * 0.45) % 1,
        routeProgress,
        source: waypointForZone(event?.fromZoneId, viewId),
        destination: waypointForZone(event?.toZoneId, viewId),
        viewId,
        routeVariant,
        dock: event?.dockId === 'A-DOCK-01' ? 0 : event?.kind === 'outbound-staging' ? 2 : -1,
        locked,
        accent: event ? tone[event.kind] : '#75dfff',
        pointer: pointer.current,
      });
      const readout = Math.floor(elapsed.current / 145);
      if (readout !== lastReadout) {
        lastReadout = readout;
        setTime(t);
      }
    };

    const tick = (now: number) => {
      if (visible && !document.hidden) paint(now);
      else last = 0;
      request = requestAnimationFrame(tick);
    };
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    visibility.observe(element);
    const redraw = () => { last = 0; paint(performance.now()); };
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    const trackScroll = () => {
      if (!visible || !playing || !coarsePointer.matches) return;
      const bounds = element.getBoundingClientRect();
      scrollScan.current = Math.max(0, Math.min(1, 1 - bounds.bottom / (window.innerHeight + bounds.height)));
    };
    element.addEventListener('holo-redraw', redraw);
    window.addEventListener('scroll', trackScroll, { passive: true });
    paint(performance.now());
    // Keep a ready first frame beneath the intro without animating two floors.
    const boot = document.querySelector('.nl-boot[open]');
    const play = () => { last = 0; request = requestAnimationFrame(tick); };
    if (playing && boot) boot.addEventListener('close', play, { once: true });
    else if (playing) play();
    return () => {
      boot?.removeEventListener('close', play);
      cancelAnimationFrame(request);
      visibility.disconnect();
      element.removeEventListener('holo-redraw', redraw);
      window.removeEventListener('scroll', trackScroll);
    };
  }, [size, playing, viewId]);

  function illuminate(event: PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
    pointer.current = { x, y };
    event.currentTarget.style.setProperty('--scan-x', `${x * 100}%`);
    event.currentTarget.style.setProperty('--scan-y', `${y * 100}%`);
    if (!playing) stage.current?.dispatchEvent(new Event('holo-redraw'));
  }

  function replay() {
    elapsed.current = 0;
    setTime(0);
    if (!reduce) setPlaying(true);
    stage.current?.dispatchEvent(new Event('holo-redraw'));
  }

  const snapshot = getHoloShiftSnapshot(Math.min(1, time / reconcileAt), viewId);
  const current = snapshot.activeEvent;
  const audited = time >= reconcileAt;
  const scanPercent = Math.min(100, Math.floor(time / reconcileAt * 100));
  const inbound = snapshot.viewEvents.filter(event => event.kind === 'inbound');
  const outbound = snapshot.viewEvents.filter(event => event.kind === 'outbound-staging');
  const wavePieces = (events: typeof snapshot.events) => events.reduce((sum, event) => sum + event.movedPieces, 0);
  const match = snapshot.trackedReconciliationVariance === 0;
  const tagPositions = useMemo(() => placeTags(viewId, size.width, size.height, size.compact), [viewId, size]);

  return (
    <div className="holo-console" ref={stage} data-locked={audited && match} data-floor-view={viewId}>
      <div className="holo-console-top">
        <div><span className="holo-live-dot" /><strong>WAREHOUSE A</strong><span className="holo-mode">SIMULATED SHIFT</span></div>
        <span className="holo-network"> A-PRIMARY <span> / </span> FLOOR VIEW</span>
      </div>
      <div className="holo-scene" onPointerMove={illuminate} onPointerDown={illuminate}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="holo-readout">
          <div className="holo-readout-label">{audited ? 'RECONCILIATION COMPLETE' : 'INVENTORY RECONCILIATION'}</div>
          <div className="holo-headline">{audited ? match ? 'ZERO VARIANCE' : 'VARIANCE FOUND' : `${scanPercent.toString().padStart(2, '0')}%`}</div>
          <div className="holo-status">{audited ? `${format.format(snapshot.trackedReconciliationVariance)} PCS DIFFERENCE` : 'SCANNING REPLAY ZONES'}</div>
        </div>
        {tagPositions.map(({ id, ...position }) => {
          const zone = snapshot.viewZones.find(item => item.id === id);
          if (!zone) return null;
          const active = current?.fromZoneId === zone.id || current?.toZoneId === zone.id;
          return <div className="holo-map-tag" key={zone.id} style={position} data-active={active} aria-hidden="true"><span>{zone.label}</span><b>{format.format(zone.currentPieces)}</b></div>;
        })}
        <div className="holo-scene-label">WAREHOUSE A · SCHEMATIC FLOOR</div>
      </div>
      <div className="holo-dock-rail" role="group" aria-label="Warehouse A floor views">
        {HOLO_SHIFT_VIEWS.map(view => <button key={view.id} type="button" aria-pressed={view.id === viewId} onClick={() => setViewId(view.id)}><span>{view.id}</span><b>{view.label}</b></button>)}
      </div>
      <div className="holo-telemetry">
        <div className="holo-metric"><span>INBOUND WAVE</span><strong>{format.format(wavePieces(inbound))}<small> pcs</small></strong><span>{inbound.filter(event => event.state === 'complete').length} LPs on manifest</span></div>
        <div className="holo-metric"><span>REPLAY MOVES</span><strong>{snapshot.completedMoves}<small> / {snapshot.events.length}</small></strong><span>{format.format(snapshot.trackedCurrentPieces)} pcs in view</span></div>
        <div className="holo-metric"><span>OUTBOUND STAGING</span><strong>{format.format(wavePieces(outbound))}<small> pcs</small></strong><span>Dispatch lane</span></div>
      </div>
      <div className="holo-console-bottom">
        <div className="holo-event"><span>{current?.recordId || 'LEDGER CHECK'}</span><strong>{current ? `${current.label} · ${current.quantity} pcs` : audited ? 'Inventory totals reconciled' : 'Awaiting scan'}</strong></div>
        <div className="holo-controls">
          <button type="button" aria-label={playing ? 'Pause shift replay' : 'Play shift replay'} onClick={() => setPlaying(!playing)}>{playing ? <Pause /> : <Play />}</button>
          <button type="button" aria-label="Restart shift replay" onClick={replay}><RotateCcw /></button>
        </div>
      </div>
      <div className="holo-progress" aria-hidden="true"><i style={{ transform: `scaleX(${time})` }} /></div>
      <details className="holo-zone-details">
        <summary>Replay zone counts</summary>
        <dl>{snapshot.viewZones.map(zone => <div key={zone.id}><dt><a href={zone.href}>{zone.label}</a></dt><dd>{format.format(zone.currentPieces)} pcs</dd></div>)}</dl>
      </details>
    </div>
  );
}
