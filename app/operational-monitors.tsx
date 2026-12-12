"use client";

/* eslint-disable @next/next/no-html-link-for-pages */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AdminFitInput } from "./admin-fit-input";
import { AdminTable } from "./admin-table-fit";
import { AlertTriangle, Download, ExternalLink, History, MapPin, Printer, Search, ShieldCheck, X } from "lucide-react";
import { useDemo } from "./demo-context";
import type { LicensePlate, Movement, ReplenishmentOrder } from "./demo-data";
import { adjustmentRows, inventoryRows, locationHealth, roDisplayStatus, type InventoryMonitorRow } from "./monitor-model";

const PAGE_SIZE = 25;
const dateTime = (value?: string) => value ? new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "Not recorded";
const searchable = (...values: unknown[]) => values.join(" ").toLowerCase();
const csvCell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

function downloadCsv(name: string, headers: string[], rows: unknown[][]) {
  const blob = new Blob([[headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob); anchor.download = name; anchor.click(); URL.revokeObjectURL(anchor.href);
}

function useQuerySeed(setQuery: (value: string) => void, setLocation?: (value: string) => void) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("query"); const location = params.get("location");
    if (query) setQuery(query); if (location) { setQuery(location); setLocation?.(location); }
  }, [setQuery, setLocation]);
}

function MonitorAccess({ children }: { children: ReactNode }) {
  const { actor, allowed } = useDemo();
  const canView = ["Owner", "Warehouse Manager", "Inventory Controller"].includes(actor.role) || allowed("Reports", "View");
  if (canView) return <>{children}</>;
  return <section className="monitor-denied"><ShieldCheck/><div><h2>Operational monitor access is restricted</h2><p>{actor.name} is previewing the {actor.role} role. Warehouse associates continue to use Warehouse Floor; monitor visibility requires an authorized reporting or management role.</p></div></section>;
}

function MonitorHeader({ title, text, count, onExport }: { title: string; text: string; count: number; onExport: () => void }) {
  return <div className="monitor-head"><div><p>OPERATIONS MONITORS · READ ONLY</p><h1>{title}</h1><span>{text}</span></div><div className="monitor-head-actions"><b>{count.toLocaleString()} RECORDS</b><button onClick={onExport}><Download/> CSV EXPORT</button><button onClick={() => window.print()}><Printer/> PRINT</button></div></div>;
}

function MonitorSwitcher() {
  const links = [["Inventory Monitor", "/admin/monitors/inventory"], ["RO Monitor", "/admin/monitors/ro"], ["Demand Adjustments", "/admin/monitors/adjustments"], ["Warehouse Health", "/admin/monitors/warehouse-health"]];
  return <nav className="monitor-switcher" aria-label="Operations monitors">{links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}</nav>;
}

function Pager({ page, pages, setPage }: { page: number; pages: number; setPage: (page: number) => void }) {
  return <div className="monitor-pager"><button disabled={page === 1} onClick={() => setPage(page - 1)}>PREVIOUS</button><span>PAGE {page} OF {pages}</span><button disabled={page === pages} onClick={() => setPage(page + 1)}>NEXT</button></div>;
}

function SortHead({ label, column, sort, setSort }: { label: string; column: string; sort: { key: string; direction: 1 | -1 }; setSort: (sort: { key: string; direction: 1 | -1 }) => void }) {
  const active = sort.key === column;
  return <th><button aria-label={`Sort by ${label}`} onClick={() => setSort({ key: column, direction: active ? (sort.direction === 1 ? -1 : 1) : 1 })}>{label}<span>{active ? (sort.direction === 1 ? "▲" : "▼") : "↕"}</span></button></th>;
}

function DetailPanel({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: ReactNode }) {
  return <div className="monitor-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="monitor-detail" role="dialog" aria-modal="true" aria-label={title}><header><div><small>{eyebrow}</small><h2>{title}</h2></div><button aria-label="Close record details" onClick={onClose}><X/></button></header>{children}</aside></div>;
}

function SearchField({ value, onChange, placeholder, wrapPlaceholder = false }: { value: string; onChange: (value: string) => void; placeholder: string; wrapPlaceholder?: boolean }) {
  const Field = wrapPlaceholder ? AdminFitInput : "input";
  return <label className="monitor-search"><Search/><Field value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}/></label>;
}

export function InventoryMonitor() {
  const { state, reconciliation } = useDemo();
  const [query, setQuery] = useState(""), [warehouse, setWarehouse] = useState("All"), [status, setStatus] = useState("All"), [kind, setKind] = useState("All");
  const [sort, setSort] = useState<{ key: string; direction: 1 | -1 }>({ key: "updatedAt", direction: -1 });
  const [page, setPage] = useState(1), [selectedId, setSelectedId] = useState<string>();
  useQuerySeed(setQuery);
  const allRows = useMemo(() => inventoryRows(state), [state]);
  const filtered = useMemo(() => allRows.filter((row) => {
    const matches = searchable(row.sku, row.description, row.id, row.warehouse, row.location, row.trailer, row.updatedBy).includes(query.toLowerCase());
    return matches && (warehouse === "All" || row.warehouse === warehouse) && (status === "All" || row.status === status) && (kind === "All" || row.kind === kind);
  }).sort((a, b) => String(a[sort.key as keyof InventoryMonitorRow]).localeCompare(String(b[sort.key as keyof InventoryMonitorRow]), undefined, { numeric: true }) * sort.direction), [allRows, query, warehouse, status, kind, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages), rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selected = allRows.find((row) => row.id === selectedId);
  const lp = selected?.kind === "LP" ? state.licensePlates.find((item) => item.id === selected.id) : undefined;
  const exportRows = filtered.map((row) => [row.sku, row.description, row.kind === "LP" ? row.id : "Unassigned bucket inventory", row.quantity, row.warehouse, row.location, row.trailer, row.status, dateTime(row.updatedAt), row.updatedBy]);
  return <MonitorAccess><MonitorSwitcher/><MonitorHeader title="Inventory Monitor" text="Locate every license plate across warehouses, work areas, and trailer custody without counting the same pieces twice." count={filtered.length} onExport={() => downloadCsv("northline-inventory-monitor.csv", ["Part Number", "Description", "LP Number", "Quantity (pcs)", "Warehouse", "Location", "Trailer Number", "Inventory Status", "Last Updated", "Last Updated By"], exportRows)}/>
    {!reconciliation.ok && <div className="safeguard" role="alert"><div><b>Reconciliation needs attention</b><p>{reconciliation.errors.join(" · ")}</p><p>Verify the listed LP quantities against Location Buckets before using totals.</p></div></div>}
    <div className="monitor-toolbar"><SearchField value={query} onChange={(value) => { setQuery(value); setPage(1); }} wrapPlaceholder placeholder="Part, description, LP, warehouse, location, trailer, or employee"/><label>WAREHOUSE<select value={warehouse} onChange={(event) => { setWarehouse(event.target.value); setPage(1); }}><option>All</option><option>Warehouse A</option><option>Warehouse B</option><option>Network transfer</option></select></label><label>RECORD TYPE<select value={kind} onChange={(event) => { setKind(event.target.value); setPage(1); }}><option>All</option><option>LP</option><option>Unassigned</option></select></label><label>STATUS<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option>All</option>{[...new Set(allRows.map((row) => row.status))].map((value) => <option key={value}>{value}</option>)}</select></label></div>
    <div className="monitor-table-wrap"><AdminTable className="monitor-table"><thead><tr><SortHead label="Part Number" column="sku" sort={sort} setSort={setSort}/><SortHead label="Description" column="description" sort={sort} setSort={setSort}/><SortHead label="LP Number" column="id" sort={sort} setSort={setSort}/><SortHead label="Quantity (pcs)" column="quantity" sort={sort} setSort={setSort}/><SortHead label="Warehouse" column="warehouse" sort={sort} setSort={setSort}/><SortHead label="Location" column="location" sort={sort} setSort={setSort}/><SortHead label="Trailer Number" column="trailer" sort={sort} setSort={setSort}/><SortHead label="Inventory Status" column="status" sort={sort} setSort={setSort}/><SortHead label="Last Updated" column="updatedAt" sort={sort} setSort={setSort}/><SortHead label="Last Updated By" column="updatedBy" sort={sort} setSort={setSort}/></tr></thead><tbody>{rows.map((row) => <tr key={row.id} tabIndex={0} className={selectedId === row.id ? "selected" : ""} onClick={() => setSelectedId(row.id)} onKeyDown={(event) => { if (event.key === "Enter") setSelectedId(row.id); }}><td data-label="Part Number"><b>{row.sku}</b></td><td data-label="Description">{row.description}</td><td data-label="LP Number"><span className={row.kind === "Unassigned" ? "record-kind" : "mono"}>{row.kind === "LP" ? row.id : "UNASSIGNED"}</span></td><td data-label="Quantity (pcs)" className="number">{row.quantity.toLocaleString()}</td><td data-label="Warehouse">{row.warehouse}</td><td data-label="Location" className="mono">{row.location}</td><td data-label="Trailer Number" className="mono">{row.trailer}</td><td data-label="Inventory Status"><span className={`monitor-status ${row.status.toLowerCase().replaceAll(" ", "-")}`}>{row.status}</span></td><td data-label="Last Updated">{dateTime(row.updatedAt)}</td><td data-label="Last Updated By">{row.updatedBy}</td></tr>)}</tbody></AdminTable></div><Pager page={currentPage} pages={pages} setPage={setPage}/>
    {selected && <InventoryDetail row={selected} lp={lp} onClose={() => setSelectedId(undefined)}/>}</MonitorAccess>;
}

function InventoryDetail({ row, lp, onClose }: { row: InventoryMonitorRow; lp?: LicensePlate; onClose: () => void }) {
  const { state } = useDemo();
  useEffect(() => { const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; addEventListener("keydown", close); return () => removeEventListener("keydown", close); }, [onClose]);
  const product = state.products.find((item) => item.sku === row.sku);
  const movements = state.movements.filter((item) => lp ? item.lpId === lp.id : item.sku === row.sku && (item.source === row.location || item.destination === row.location));
  const related = state.replenishmentOrders.filter((ro) => ro.sku === row.sku && [ro.sourceLocation, ro.destinationLocation].includes(lp?.locationId ?? row.location));
  const children = lp ? state.licensePlates.filter((item) => item.parentLpId === lp.id) : [];
  return <DetailPanel title={lp?.id ?? "Unassigned bucket inventory"} eyebrow="INVENTORY RECORD" onClose={onClose}><div className="detail-summary"><div><small>PART</small><b>{row.sku}</b><span>{row.description}</span></div><div><small>CURRENT QUANTITY</small><strong>{row.quantity.toLocaleString()} pcs</strong><span>{product ? `${product.packaging.piecesPerBox} pcs/${product.unit.toLowerCase()} · ${product.packaging.piecesPerPallet} pcs/pallet` : "Piece quantity"}</span></div></div><dl className="detail-list"><dt>Warehouse / location</dt><dd>{row.warehouse} · {row.location}</dd><dt>Trailer custody</dt><dd>{row.trailer}</dd><dt>Availability / hold</dt><dd>{row.status}</dd><dt>Parent LP</dt><dd>{lp?.parentLpId ?? "None"}</dd><dt>Child LPs</dt><dd>{children.map((item) => item.id).join(", ") || "None"}</dd><dt>Last employee update</dt><dd>{row.updatedBy} · {dateTime(row.updatedAt)}</dd></dl><div className="detail-links"><a href={`/admin/monitors/ro?query=${encodeURIComponent(related[0]?.id ?? row.sku)}`}>VIEW RELATED ROs <ExternalLink/></a><a href={`/admin/monitors/adjustments?query=${encodeURIComponent(row.location)}`}>VIEW ADJUSTMENTS <ExternalLink/></a></div><HistoryList movements={movements}/></DetailPanel>;
}

function HistoryList({ movements }: { movements: Movement[] }) {
  return <section className="monitor-history"><h3><History/> COMPLETE MOVEMENT HISTORY</h3>{movements.length ? [...movements].sort((a, b) => b.at.localeCompare(a.at)).map((movement) => <article key={movement.id}><i/><div><b>{movement.action.replaceAll("_", " ")}</b><span>{movement.source} → {movement.destination}</span><small>{movement.id} · {movement.quantity.toLocaleString()} pcs · {movement.actor} · {dateTime(movement.at)}</small></div></article>) : <p>No posted movement is linked to this record yet. Its current balance came from the reconciled baseline import.</p>}</section>;
}

type RoRow = { id: string; sku: string; description: string; linked: string; requested: number; picked: number; dropped: number; source: string; destination: string; route: string; status: string; priority: string; updatedAt: string; updatedBy: string };

export function RoMonitor() {
  const { state } = useDemo();
  const [query, setQuery] = useState(""), [status, setStatus] = useState("All"), [priority, setPriority] = useState("All");
  const [sort, setSort] = useState<{ key: string; direction: 1 | -1 }>({ key: "updatedAt", direction: -1 });
  const [page, setPage] = useState(1), [selectedId, setSelectedId] = useState<string>();
  useQuerySeed(setQuery);
  const allRows = useMemo<RoRow[]>(() => state.replenishmentOrders.map((ro) => {
    const product = state.products.find((item) => item.sku === ro.sku);
    const linked = [...new Set(state.movements.filter((item) => (item.reference === ro.id || item.relatedRecord === ro.id) && item.lpId).map((item) => item.lpId!))];
    const lastMovement = state.movements.find((item) => item.reference === ro.id || item.relatedRecord === ro.id);
    const updatedAt = ro.completedAt ?? ro.cancelledAt ?? ro.droppedAt ?? ro.pickedAt ?? ro.authorizedOverride?.at ?? lastMovement?.at ?? ro.createdAt;
    const updatedBy = ro.cancelledBy ?? ro.droppedBy ?? ro.pickedBy ?? ro.authorizedOverride?.by ?? lastMovement?.actor ?? ro.requestedBy;
    return { id: ro.id, sku: ro.sku, description: product?.name ?? "Unknown product", linked: linked.join(", ") || "—", requested: ro.requestedQty, picked: ro.pickedQty, dropped: ro.droppedQty, source: ro.sourceLocation, destination: ro.destinationLocation, route: ro.routeId, status: roDisplayStatus(ro), priority: ro.priority, updatedAt, updatedBy };
  }), [state]);
  const filtered = useMemo(() => allRows.filter((row) => searchable(...Object.values(row)).includes(query.toLowerCase()) && (status === "All" || row.status === status) && (priority === "All" || row.priority === priority)).sort((a, b) => String(a[sort.key as keyof RoRow]).localeCompare(String(b[sort.key as keyof RoRow]), undefined, { numeric: true }) * sort.direction), [allRows, query, status, priority, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), currentPage = Math.min(page, pages), rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selected = state.replenishmentOrders.find((item) => item.id === selectedId);
  return <MonitorAccess><MonitorSwitcher/><MonitorHeader title="RO Monitor" text="Investigate replenishment and material-delivery activity from request through route custody, drop, cancellation, or exception." count={filtered.length} onExport={() => downloadCsv("northline-ro-monitor.csv", ["RO Number", "Part Number", "Description", "Linked LPs", "Requested Quantity", "Picked Quantity", "Dropped Quantity", "From Location", "To Location", "Route", "Status", "Priority", "Last Updated", "Last Updated By"], filtered.map((row) => [row.id, row.sku, row.description, row.linked, row.requested, row.picked, row.dropped, row.source, row.destination, row.route, row.status, row.priority, dateTime(row.updatedAt), row.updatedBy]))}/><div className="monitor-toolbar compact"><SearchField value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="RO, part, description, LP, route, location, or employee"/><label>STATUS<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option>All</option>{[...new Set(allRows.map((row) => row.status))].map((value) => <option key={value}>{value}</option>)}</select></label><label>PRIORITY<select value={priority} onChange={(event) => { setPriority(event.target.value); setPage(1); }}><option>All</option><option>Normal</option><option>High</option><option>Critical</option></select></label></div><div className="monitor-table-wrap"><AdminTable className="monitor-table ro-table"><thead><tr>{[["RO Number", "id"], ["Part Number", "sku"], ["Description", "description"], ["LP Number / Linked LPs", "linked"], ["Requested (pcs)", "requested"], ["Picked (pcs)", "picked"], ["Dropped (pcs)", "dropped"], ["From Location", "source"], ["To Location", "destination"], ["Route", "route"], ["Status", "status"], ["Priority", "priority"], ["Last Updated", "updatedAt"], ["Last Updated By", "updatedBy"]].map(([label, column]) => <SortHead key={column} label={label} column={column} sort={sort} setSort={setSort}/>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id} tabIndex={0} onClick={() => setSelectedId(row.id)} onKeyDown={(event) => { if (event.key === "Enter") setSelectedId(row.id); }}><td data-label="RO Number"><b className="mono">{row.id}</b></td><td data-label="Part Number" className="mono">{row.sku}</td><td data-label="Description">{row.description}</td><td data-label="LP Number / Linked LPs" className="mono">{row.linked}</td><td data-label="Requested (pcs)" className="number">{row.requested}</td><td data-label="Picked (pcs)" className="number">{row.picked}</td><td data-label="Dropped (pcs)" className="number">{row.dropped}</td><td data-label="From Location" className="mono">{row.source}</td><td data-label="To Location" className="mono">{row.destination}</td><td data-label="Route">{row.route}</td><td data-label="Status"><span className={`monitor-status ${row.status.toLowerCase().replaceAll(" ", "-")}`}>{row.status}</span></td><td data-label="Priority">{row.priority}</td><td data-label="Last Updated">{dateTime(row.updatedAt)}</td><td data-label="Last Updated By">{row.updatedBy}</td></tr>)}</tbody></AdminTable></div><Pager page={currentPage} pages={pages} setPage={setPage}/>{selected && <RoDetail ro={selected} onClose={() => setSelectedId(undefined)}/>}</MonitorAccess>;
}

function RoDetail({ ro, onClose }: { ro: ReplenishmentOrder; onClose: () => void }) {
  const { state } = useDemo();
  const movements = state.movements.filter((item) => item.reference === ro.id || item.relatedRecord === ro.id);
  const linked = [...new Set(movements.flatMap((item) => item.lpId ? [item.lpId] : []))];
  const exception = state.exceptions.find((item) => item.relatedRecord === ro.id);
  const timeline: { key: string; action: string; actor: string; at?: string; detail: string }[] = [
    { key: "created", action: "Created", actor: ro.requestedBy, at: ro.createdAt, detail: `${ro.requestedQty} pcs requested · ${ro.sourceLocation} → ${ro.destinationLocation}` },
    ...(ro.assignedTo !== "Unassigned" ? [{ key: "assigned", action: "Assigned", actor: ro.assignedTo, detail: `Assigned to ${ro.assignedTo}; assignment timestamp was not retained in the original seed record.` }] : []),
    ...[...movements].sort((a, b) => a.at.localeCompare(b.at)).map((movement) => ({ key: movement.id, action: movement.action.replaceAll("_", " "), actor: movement.actor, at: movement.at, detail: `${movement.quantity} pcs · ${movement.source} → ${movement.destination}` })),
    ...(ro.authorizedOverride ? [{ key: "override", action: "Authorized override", actor: ro.authorizedOverride.by, at: ro.authorizedOverride.at, detail: ro.authorizedOverride.reason }] : []),
    ...(ro.cancelledAt ? [{ key: "cancelled", action: "Cancelled", actor: ro.cancelledBy ?? "Not recorded", at: ro.cancelledAt, detail: ro.cancellationReason ?? "No reason retained" }] : []),
    ...(exception ? [{ key: exception.id, action: "Exception", actor: exception.owner, at: exception.history?.[0]?.at, detail: exception.notes }] : []),
  ];
  return <DetailPanel title={ro.id} eyebrow={`${ro.kind.toUpperCase()} · ${roDisplayStatus(ro).toUpperCase()}`} onClose={onClose}><div className="detail-summary"><div><small>PART / ROUTE</small><b>{ro.sku}</b><span>{ro.routeId} · {ro.sourceLocation} → {ro.destinationLocation}</span></div><div><small>QUANTITY PROGRESS</small><strong>{ro.droppedQty} / {ro.requestedQty} pcs</strong><span>{ro.pickedQty} picked · {ro.droppedQty} dropped</span></div></div><dl className="detail-list"><dt>Linked LPs</dt><dd>{linked.join(", ") || "No LP-specific route transaction recorded"}</dd><dt>Priority</dt><dd>{ro.priority}</dd><dt>Assigned to</dt><dd>{ro.assignedTo}</dd><dt>Due</dt><dd>{ro.dueAt}</dd><dt>Reason</dt><dd>{ro.reason}</dd></dl><div className="detail-links"><a href={`/admin/monitors/inventory?query=${encodeURIComponent(ro.sku)}`}>VIEW INVENTORY <ExternalLink/></a><a href={`/admin/monitors/warehouse-health?location=${encodeURIComponent(ro.destinationLocation)}`}>VIEW DESTINATION HEALTH <ExternalLink/></a></div><section className="monitor-history"><h3><History/> OPERATIONAL TIMELINE</h3>{timeline.map((event) => <article key={event.key}><i/><div><b>{event.action}</b><span>{event.detail}</span><small>{event.actor} · {dateTime(event.at)}</small></div></article>)}</section><p className="read-only-note"><ShieldCheck/> This monitor is read-only. Pick and Drop remain protected Warehouse Floor actions, preventing duplicate execution here.</p></DetailPanel>;
}

export function DemandAdjustmentMonitor() {
  const { state } = useDemo();
  const [query, setQuery] = useState(""), [warehouse, setWarehouse] = useState("All"), [sort, setSort] = useState<{ key: string; direction: 1 | -1 }>({ key: "at", direction: -1 });
  const [page, setPage] = useState(1), [selectedId, setSelectedId] = useState<string>(); useQuerySeed(setQuery);
  const allRows = useMemo(() => adjustmentRows(state), [state]);
  const filtered = useMemo(() => allRows.filter((row) => searchable(...Object.values(row)).includes(query.toLowerCase()) && (warehouse === "All" || row.warehouse === warehouse)).sort((a, b) => String(a[sort.key as keyof typeof a]).localeCompare(String(b[sort.key as keyof typeof b]), undefined, { numeric: true }) * sort.direction), [allRows, query, warehouse, sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), currentPage = Math.min(page, pages); const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE); const selected = allRows.find((row) => row.id === selectedId);
  return <MonitorAccess><MonitorSwitcher/><MonitorHeader title="Demand Adjustment Monitor" text="Review every authorized physical-count correction without erasing the movements that preceded it." count={filtered.length} onExport={() => downloadCsv("northline-demand-adjustments.csv", ["Adjustment ID", "Part Number", "Description", "Warehouse", "Location", "Previous Quantity", "New Quantity", "Difference", "Reason / Notes", "Adjusted By", "Timestamp"], filtered.map((row) => [row.id, row.sku, row.description, row.warehouse, row.location, row.previous, row.next, row.difference, row.reason, row.actor, dateTime(row.at)]))}/><div className="monitor-toolbar compact"><SearchField value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Adjustment, part, location, reason, or employee"/><label>WAREHOUSE<select value={warehouse} onChange={(event) => { setWarehouse(event.target.value); setPage(1); }}><option>All</option><option>Warehouse A</option><option>Warehouse B</option></select></label></div>{!filtered.length && <div className="monitor-empty"><AlertTriangle/><div><b>No authorized adjustments match this view.</b><p>Use Adjust Inventory with an authorized controller role to append a correction. Reset Demo restores the connected baseline.</p></div></div>}<div className="monitor-table-wrap"><AdminTable className="monitor-table"><thead><tr>{[["Adjustment ID", "id"], ["Part Number", "sku"], ["Description", "description"], ["Warehouse", "warehouse"], ["Location", "location"], ["Previous (pcs)", "previous"], ["New (pcs)", "next"], ["Difference (pcs)", "difference"], ["Reason / Notes", "reason"], ["Adjusted By", "actor"], ["Timestamp", "at"]].map(([label, column]) => <SortHead key={column} label={label} column={column} sort={sort} setSort={setSort}/>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id} tabIndex={0} onClick={() => setSelectedId(row.id)} onKeyDown={(event) => { if (event.key === "Enter") setSelectedId(row.id); }}><td data-label="Adjustment ID"><b className="mono">{row.id}</b></td><td data-label="Part Number" className="mono">{row.sku}</td><td data-label="Description">{row.description}</td><td data-label="Warehouse">{row.warehouse}</td><td data-label="Location" className="mono">{row.location}</td><td data-label="Previous (pcs)" className="number">{row.previous}</td><td data-label="New (pcs)" className="number">{row.next}</td><td data-label="Difference (pcs)" className={`number ${row.difference < 0 ? "negative" : "positive"}`}>{row.difference > 0 ? "+" : ""}{row.difference}</td><td data-label="Reason / Notes">{row.reason}</td><td data-label="Adjusted By">{row.actor}</td><td data-label="Timestamp">{dateTime(row.at)}</td></tr>)}</tbody></AdminTable></div><Pager page={currentPage} pages={pages} setPage={setPage}/>{selected && <DetailPanel title={selected.id} eyebrow="AUTHORIZED INVENTORY CORRECTION" onClose={() => setSelectedId(undefined)}><div className="detail-summary"><div><small>PART / LOCATION</small><b>{selected.sku}</b><span>{selected.warehouse} · {selected.location}</span></div><div><small>PHYSICAL CORRECTION</small><strong>{selected.previous} → {selected.next} pcs</strong><span>{selected.difference > 0 ? "+" : ""}{selected.difference} pcs</span></div></div><dl className="detail-list"><dt>Reason / notes</dt><dd>{selected.reason}</dd><dt>Adjusted by</dt><dd>{selected.actor}</dd><dt>Timestamp</dt><dd>{dateTime(selected.at)}</dd></dl><div className="detail-links"><a href={`/admin/monitors/inventory?location=${encodeURIComponent(selected.location)}`}>VIEW INVENTORY <ExternalLink/></a><a href={`/admin/monitors/ro?location=${encodeURIComponent(selected.location)}`}>VIEW RELATED ROs <ExternalLink/></a><a href="/warehouse/adjust">AUTHORIZED ADJUST INVENTORY <ExternalLink/></a></div><HistoryList movements={state.movements.filter((item) => item.sku === selected.sku && (item.source === selected.location || item.destination === selected.location))}/></DetailPanel>}</MonitorAccess>;
}

export function WarehouseHealthMonitor() {
  const { state } = useDemo(); const [warehouse, setWarehouse] = useState("Warehouse A"), [query, setQuery] = useState(""), [selectedId, setSelectedId] = useState<string>();
  const selectLocation = useCallback((location: string) => setSelectedId(location), []);
  useQuerySeed(setQuery, selectLocation);
  const locations = state.locations.filter((location) => location.warehouse === warehouse && location.locationKind !== "Trailer" && searchable(location.id, location.label, location.zone, location.assignedSku).includes(query.toLowerCase()));
  const healthRows = locations.map((location) => ({ location, health: locationHealth(state, location) }));
  const selected = state.locations.find((location) => location.id === selectedId);
  return <MonitorAccess><MonitorSwitcher/><MonitorHeader title="Warehouse Health" text="Location-level Min/Max health uses each dedicated SKU configuration; general-purpose areas remain explicitly unconfigured." count={locations.length} onExport={() => downloadCsv("northline-warehouse-health.csv", ["Warehouse", "Location", "Purpose", "Assigned SKU", "Available Quantity", "Minimum", "Maximum", "Health"], healthRows.map(({ location, health }) => [location.warehouse, location.id, location.purpose, health.sku ?? "Not configured", health.quantity, health.minimum, health.maximum, health.state]))}/><div className="health-toolbar"><div className="warehouse-tabs"><button className={warehouse === "Warehouse A" ? "active" : ""} onClick={() => setWarehouse("Warehouse A")}>WAREHOUSE A</button><button className={warehouse === "Warehouse B" ? "active" : ""} onClick={() => setWarehouse("Warehouse B")}>WAREHOUSE B</button></div><SearchField value={query} onChange={setQuery} placeholder="Location, zone, label, or assigned part"/><div className="health-legend"><span><i className="red"/> BELOW MIN</span><span><i className="yellow"/> MIN–74% MAX</span><span><i className="green"/> 75%+ MAX</span><span><i className="neutral"/> NOT CONFIGURED</span></div></div><div className="health-grid">{healthRows.map(({ location, health }) => <button key={location.id} className={`health-square ${health.state.toLowerCase().replaceAll(" ", "-")}`} onClick={() => setSelectedId(location.id)} aria-label={`${location.id}: ${health.state}`}><span>{location.zone}</span><b>{location.id}</b><small>{health.sku ?? "GENERAL PURPOSE"}</small><strong>{health.state === "Not configured" ? "N/C" : `${health.quantity} pcs`}</strong><em>{health.state}</em></button>)}</div>{selected && <LocationDetail locationId={selected.id} onClose={() => setSelectedId(undefined)}/>}</MonitorAccess>;
}

function LocationDetail({ locationId, onClose }: { locationId: string; onClose: () => void }) {
  const { state, available } = useDemo(); const location = state.locations.find((item) => item.id === locationId)!; const health = locationHealth(state, location);
  const buckets = state.balances.filter((item) => item.locationId === locationId); const lps = state.licensePlates.filter((item) => item.locationId === locationId && item.status !== "Depleted");
  const ros = state.replenishmentOrders.filter((item) => [item.sourceLocation, item.destinationLocation].includes(locationId)); const incoming = ros.filter((item) => item.destinationLocation === locationId && !["Completed", "Cancelled"].includes(item.status));
  const last = [...state.movements].filter((item) => item.source === locationId || item.destination === locationId).sort((a, b) => b.at.localeCompare(a.at))[0];
  return <DetailPanel title={location.id} eyebrow={`${location.warehouse.toUpperCase()} · ${location.purpose.toUpperCase()}`} onClose={onClose}><div className={`location-health-callout ${health.state.toLowerCase().replaceAll(" ", "-")}`}><MapPin/><div><small>CURRENT LOCATION HEALTH</small><strong>{health.state}</strong><span>{health.explanation}</span></div></div><dl className="detail-list"><dt>Assigned part</dt><dd>{health.sku ?? "General purpose / multiple SKUs"}</dd><dt>Current available</dt><dd>{health.quantity.toLocaleString()} pcs</dd><dt>Configured Min</dt><dd>{health.state === "Not configured" ? "Not configured" : `${health.minimum.toLocaleString()} pcs`}</dd><dt>Physical-capacity Max</dt><dd>{health.state === "Not configured" ? "Not used for health" : `${health.maximum.toLocaleString()} pcs`}</dd><dt>LPs at location</dt><dd>{lps.map((item) => `${item.id} (${item.currentQty})`).join(", ") || "None"}</dd><dt>Outstanding ROs</dt><dd>{ros.filter((item) => !["Completed", "Cancelled"].includes(item.status)).map((item) => item.id).join(", ") || "None"}</dd><dt>Incoming material</dt><dd>{incoming.reduce((sum, item) => sum + Math.max(0, item.requestedQty - item.droppedQty), 0)} pcs across {incoming.length} RO(s)</dd><dt>Last transaction</dt><dd>{last ? `${last.id} · ${last.action.replaceAll("_", " ")} · ${dateTime(last.at)}` : "No posted movement"}</dd><dt>Last employee update</dt><dd>{last?.actor ?? "Baseline import"}</dd></dl>{buckets.length > 0 && <section className="bucket-breakdown"><h3>INVENTORY BUCKETS AT THIS LOCATION</h3>{buckets.map((bucket) => <div key={bucket.sku}><span><b>{bucket.sku}</b><small>{location.assignedSku === bucket.sku ? "Dedicated health bucket" : "Additional SKU bucket"}</small></span><strong>{available(bucket)} available / {bucket.onHand} on hand</strong></div>)}</section>}<div className="detail-links"><a href={`/admin/monitors/inventory?location=${encodeURIComponent(location.id)}`}>VIEW INVENTORY <ExternalLink/></a><a href={`/admin/monitors/ro?location=${encodeURIComponent(location.id)}`}>VIEW ROs <ExternalLink/></a></div><HistoryList movements={state.movements.filter((item) => item.source === location.id || item.destination === location.id)}/></DetailPanel>;
}
