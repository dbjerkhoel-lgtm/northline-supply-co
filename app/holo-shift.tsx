"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { getHoloShiftSnapshot, HOLO_SHIFT_EVENTS, HOLO_SHIFT_ZONES } from './holo-shift-model';
import { drawHoloFloor, floorProjection } from './holo-floor-renderer';

const cycleMs = 22_000;
const reconcileAt = 0.83;
const format = new Intl.NumberFormat('en-US');
const tone = { inbound: '#64dcff', pick: '#b8a0ff', drop: '#b8a0ff', 'outbound-staging': '#72efc9' };
const pointAt = (id: string | undefined) => HOLO_SHIFT_ZONES.find(zone => zone.id === id);

export function HoloShift() {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0.5, y: 0.5 });
  const scrollScan = useRef(0);
  const elapsed = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(() => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [reduce, setReduce] = useState(false);
  const [size, setSize] = useState({ width: 640, height: 340 });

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
      setSize({ width, height });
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
      const event = HOLO_SHIFT_EVENTS.find(item => op >= item.start && op < item.end);
      const locked = t >= reconcileAt;
      const routeProgress = locked ? (t - reconcileAt) / (1 - reconcileAt) : event ? (op - event.start) / (event.end - event.start) : 0;
      drawHoloFloor(ctx, size.width, size.height, {
        phase: (t * 3.5 + pointer.current.y * 0.22 + scrollScan.current * 0.45) % 1,
        routeProgress,
        source: pointAt(event?.fromZoneId),
        destination: pointAt(event?.toZoneId),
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
    if (playing) request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      visibility.disconnect();
      element.removeEventListener('holo-redraw', redraw);
      window.removeEventListener('scroll', trackScroll);
    };
  }, [size, playing]);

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

  const snapshot = getHoloShiftSnapshot(Math.min(1, time / reconcileAt));
  const current = snapshot.activeEvent;
  const audited = time >= reconcileAt;
  const scanPercent = Math.min(100, Math.floor(time / reconcileAt * 100));
  const inbound = snapshot.events.filter(event => event.kind === 'inbound');
  const outbound = snapshot.events.filter(event => event.kind === 'outbound-staging');
  const wavePieces = (events: typeof snapshot.events) => events.reduce((sum, event) => sum + event.movedPieces, 0);
  const match = snapshot.reconciliationVariance === 0;
  const plotted = snapshot.zones.filter(zone => /^(bulk|aisle-a|packing)$/.test(zone.id));
  const project = floorProjection(size.width, size.height);

  return (
    <div className="holo-console" ref={stage} data-locked={audited && match}>
      <div className="holo-console-top">
        <div><span className="holo-live-dot" /><strong>WAREHOUSE A</strong><span className="holo-mode">SIMULATED SHIFT</span></div>
        <span className="holo-network"> A-PRIMARY <span> / </span> FLOOR VIEW</span>
      </div>
      <div className="holo-scene" onPointerMove={illuminate} onPointerDown={illuminate}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="holo-readout">
          <div className="holo-readout-label">{audited ? 'RECONCILIATION COMPLETE' : 'INVENTORY RECONCILIATION'}</div>
          <div className="holo-headline">{audited ? match ? 'ZERO VARIANCE' : 'VARIANCE FOUND' : `${scanPercent.toString().padStart(2, '0')}%`}</div>
          <div className="holo-status">{audited ? `${format.format(snapshot.reconciliationVariance)} PCS DIFFERENCE` : 'SCANNING REPLAY ZONES'}</div>
        </div>
        {plotted.map(zone => {
          const [x, y] = project(zone.x, zone.y, 0.14);
          const active = current?.fromZoneId === zone.id || current?.toZoneId === zone.id;
          return <div className="holo-map-tag" key={zone.id} style={{ left: x, top: y } as CSSProperties} data-active={active} aria-hidden="true"><span>{zone.label}</span><b>{format.format(zone.currentPieces)}</b></div>;
        })}
        <div className="holo-dock-rail" aria-label="Warehouse A dock replay">
          {snapshot.docks.filter(dock => dock.id.startsWith('A-')).map(dock => {
            const active = dock.replayActive || current?.kind === 'outbound-staging' && dock.id === 'A-DOCK-03';
            return <span key={dock.id} title={`${dock.label} · ${active ? 'Replay active' : dock.baselineStatus}`} data-active={active}>{dock.id.replace('A-DOCK-', 'D')}</span>;
          })}
        </div>
        <div className="holo-scene-label">WAREHOUSE A · SCHEMATIC FLOOR</div>
      </div>
      <div className="holo-telemetry">
        <div className="holo-metric"><span>INBOUND WAVE</span><strong>{format.format(wavePieces(inbound))}<small> pcs</small></strong><span>{snapshot.inboundLPs} LPs on manifest</span></div>
        <div className="holo-metric"><span>REPLAY MOVES</span><strong>{snapshot.completedMoves}<small> / {snapshot.events.length}</small></strong><span>{format.format(snapshot.currentPieces)} pcs tracked</span></div>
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
        <dl>{snapshot.zones.map(zone => <div key={zone.id}><dt><a href={zone.href}>{zone.label}</a></dt><dd>{format.format(zone.currentPieces)} pcs</dd></div>)}</dl>
      </details>
    </div>
  );
}
