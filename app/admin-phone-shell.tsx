"use client";
/* eslint-disable @next/next/no-html-link-for-pages */
import { useCallback, useEffect, useRef, type ElementType } from "react";
import { ExternalLink, Menu, X } from "lucide-react";

export type AdminProcessGroup = { g: string; items: readonly (readonly [string, string, ElementType])[] };

export function AdminPhoneShell({ groups, path, memberId }: { groups: AdminProcessGroup[]; path: string; memberId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const previousOverflow = useRef<string | undefined>(undefined);
  const close = useCallback(() => {
    const wasOpen = dialog.current?.open;
    dialog.current?.close();
    if (previousOverflow.current !== undefined) {
      document.body.style.overflow = previousOverflow.current;
      previousOverflow.current = undefined;
    }
    if (wasOpen) more.current?.focus();
  }, []);
  const links = groups.flatMap(group => group.items);
  const primaryPaths = ["/admin/command", "/admin/work-queue", "/admin/receiving", "/admin/fulfillment", "/admin/inventory", "/admin/replenishment-orders"];
  const primary = primaryPaths.flatMap(href => links.filter(([, dest]) => dest === href)).slice(0, 4);
  const isActive = (href: string) => path === href || (path === "/admin" && href === (links.some(([, dest]) => dest === "/admin/command") ? "/admin/command" : "/admin/work-queue"));
  useEffect(() => { close(); }, [memberId, path, close]);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const desktop = window.matchMedia("(min-width: 701px)");
    const closeOnDesktop = () => { if (desktop.matches) close(); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => { desktop.removeEventListener("change", closeOnDesktop); if (previousOverflow.current !== undefined) document.body.style.overflow = previousOverflow.current; };
  }, [close]);
  return <div className="admin-phone-shell">
    <nav className="admin-bottom-bar" aria-label="Primary processes">
      {primary.map(([name, href, Icon]) => <a key={href} href={href} aria-current={isActive(href) ? "page" : undefined}><Icon/><span>{name}</span></a>)}
      <button ref={more} onClick={() => { previousOverflow.current = document.body.style.overflow; document.body.style.overflow = "hidden"; dialog.current?.showModal(); }} aria-haspopup="dialog"><Menu/><span>More</span></button>
    </nav>
    <dialog ref={dialog} className="admin-process-sheet" aria-labelledby="admin-sheet-title" onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="admin-sheet-surface">
        <header><div><small>NORTHLINE · FICTIONAL DEMO</small><h2 id="admin-sheet-title">Operations Command Center</h2></div><button onClick={close} aria-label="Close process menu"><X/></button></header>
        <div className="admin-sheet-list"><div className="admin-sheet-processes">{groups.map(group => <nav key={group.g} aria-label={group.g}><h3>{group.g}</h3>{group.items.map(([name, href, Icon]) => <a key={href} href={href} aria-current={isActive(href) ? "page" : undefined}><Icon/><span>{name}</span></a>)}</nav>)}</div><a href="/warehouse"><ExternalLink/><span>OPEN WAREHOUSE FLOOR</span></a></div>
      </div>
    </dialog>
  </div>;
}
