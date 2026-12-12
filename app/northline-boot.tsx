"use client";

import { useLayoutEffect, useRef } from "react";
import { drawHoloFloor, waypointForZone } from "./holo-floor-renderer";
import { HOLO_SHIFT_ZONES } from "./holo-shift-model";

const sessionKey = "northline.boot";
const duration = 2650;
const aisles = HOLO_SHIFT_ZONES.filter(zone => zone.id.startsWith("aisle-"));
const pieces = new Intl.NumberFormat("en-US");
const progress = (ms: number, start: number, span: number) => Math.max(0, Math.min(1, (ms - start) / span));

/** A projection of the replay opening balance, separate from the operational session. */
export function NorthlineBoot() {
  const dialog = useRef<HTMLDialogElement>(null);
  const eligible = useRef<boolean | undefined>(undefined);

  useLayoutEffect(() => {
    const el = dialog.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (!el || !el.showModal) return;
    if (eligible.current === undefined) {
      try {
        eligible.current = !sessionStorage.getItem(sessionKey) && !motion.matches
          && !document.referrer.startsWith(location.origin + "/");
        sessionStorage.setItem(sessionKey, "seen");
      } catch {
        // Do not trap visitors in a repeating intro if session storage is blocked.
        return;
      }
    }
    if (!eligible.current) return;

    const canvas = el.querySelector("canvas")!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const meters = el.querySelectorAll("output");
    const phase = el.querySelector("samp")!;
    el.showModal();
    let width = 0, height = 0, frame = 0;
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpi = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * dpi);
      canvas.height = Math.round(height * dpi);
      ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const start = performance.now();
    const paint = (now: number) => {
      const ms = now - start;
      if (!el.open || ms >= duration) return finish();
      const sweep = progress(ms, 80, 630);
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height * sweep);
      ctx.clip();
      // Leave room for the projected base extending beyond the aisle grid.
      ctx.translate(width * .073, 0);
      drawHoloFloor(ctx, width * .87, height, {
        bootMs: ms, phase: (ms % 1325) / 1325, dock: -1, locked: false,
        source: ms >= 1050 ? waypointForZone("receiving") : undefined,
        destination: waypointForZone("picking"), routeProgress: progress(ms, 1050, 1240),
        accent: "#8bfff2", pointer: { x: .3, y: .38 },
      });
      ctx.restore();
      if (sweep < 1) {
        ctx.fillStyle = "#8eeeff";
        ctx.fillRect(0, height * sweep, width, 1.5);
      }
      aisles.forEach(({ baselinePieces }, index) => {
        const fraction = progress(ms, 760 + index * 105, 720);
        const count = pieces.format(Math.round(baselinePieces * (1 - (1 - fraction) ** 3)));
        if (meters[index].textContent !== count) meters[index].textContent = count;
      });
      const status = ms < 730 ? "Mapping floor" : ms < 1260 ? "Indexing stock" : ms < 1730 ? "Linking docks" : "System online";
      if (phase.textContent !== status) phase.textContent = status;
      frame = requestAnimationFrame(paint);
    };

    function finish() {
      cancelAnimationFrame(frame);
      clearTimeout(deadline);
      observer.disconnect();
      motion.removeEventListener("change", finish);
      el?.removeEventListener("click", finish);
      el?.removeEventListener("cancel", finish);
      window.removeEventListener("pagehide", finish);
      if (el?.open) el.close();
    }

    const deadline = window.setTimeout(finish, duration);
    motion.addEventListener("change", finish);
    el.addEventListener("click", finish);
    el.addEventListener("cancel", finish);
    window.addEventListener("pagehide", finish);
    frame = requestAnimationFrame(paint);
    return finish;
  }, []);

  return <dialog className="nl-boot" ref={dialog} aria-label="Northline warehouse system starting">
    <div className="nl-boot-top">
      <span>HITS · Fictional demo</span>
      <button type="button" aria-label="Skip intro">Skip <span aria-hidden="true">»</span></button>
    </div>
    <div className="nl-boot-center" aria-hidden="true">
      <div className="nl-boot-name">
        <b>NORTHLINE</b>
        <span>Supply Co.</span>
      </div>
      <canvas />
      <div className="nl-boot-meters">
        {aisles.map(zone => <div key={zone.id}><span>{zone.label}</span><output>0</output><small>pcs</small></div>)}
      </div>
    </div>
    <div className="nl-boot-foot">
      <span>Warehouse A</span>
      <samp>Mapping floor</samp>
    </div>
  </dialog>;
}
