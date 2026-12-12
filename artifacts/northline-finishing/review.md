# Northline Supply Co. · Release verification

[Public demo](https://northline-preview.handsinthesmoke.com/) · [Phone recording](northline-boot-390.webm) · [Interactive screenshot comparison](compare.html)

This is a fictional HITS demonstration. Sites version 12 uses source `e7c055c6b3128ade27d0ceaf0e6b98f7ff900c1f`. The before captures use Northline commit `ace6845`, which includes the round-2 admin work and the [Chamber return link](https://handsinthesmoke.com/showroom/chamber). The link destination was left unchanged. The application and test sources in the packaged checkout were compared with the private GitHub checkout.

## First public visit

The grid sweeps across the floor, nine racks rise into place, three aisle counts roll to their sample opening balances, and the dock indicators light in sequence. The name locks in above the map before the home replay takes over. The opening uses the replay's existing geometry and sample records. It makes no inventory transactions.

| Event | Time from opening |
| --- | --- |
| Scan and map reveal | 0–0.93 s |
| Rack assembly | 0.42–1.28 s |
| Aisle counters | 0.76–1.69 s |
| Dock lights | 1.26, 1.38 and 1.50 s |
| Northline wordmark | 1.43–1.91 s |
| Transition to public page | 2.39–2.65 s |

Measured on the live site, the opening lasted **2664 ms at 390px** and **2663 ms at 1440px**. These timings measure the open dialog, excluding navigation and network time. The 390 × 844 recording is a Chrome capture of the release build. Tap anywhere on a phone or click on desktop to dismiss. The checks included first arrival at the catalog, reload after skipping, internal navigation back to home, a normal full playback and a reduced-motion visit. When session storage is unavailable the intro is skipped.

The recording is a real-time capture from a warmed browser with fresh tab storage. Cold headless runs occasionally dropped opening frames, especially under concurrent build load. The duration held close to 2.65 seconds. The recording does not establish a hardware frame rate on a physical phone.

## Four table comparisons

[View the pairs side by side](compare.html) or open the original full-page images below. Only Hot Calls has an Action column. The other tables retain their own final fields and existing row interactions.

| Screen | 390px | 1440px | 1024px | 1152px |
| --- | --- | --- | --- | --- |
| Hot Call Monitor | [Before](admin-management-hot-calls-390-before.png) · [After](admin-management-hot-calls-390-after.png) | [Before](admin-management-hot-calls-1440-before.png) · [After](admin-management-hot-calls-1440-after.png) | [Before](admin-management-hot-calls-1024-before.png) · [After](admin-management-hot-calls-1024-after.png) | [Before](admin-management-hot-calls-1152-before.png) · [After](admin-management-hot-calls-1152-after.png) |
| Demand Adjustment Monitor | [Before](admin-monitors-adjustments-390-before.png) · [After](admin-monitors-adjustments-390-after.png) | [Before](admin-monitors-adjustments-1440-before.png) · [After](admin-monitors-adjustments-1440-after.png) | [Before](admin-monitors-adjustments-1024-before.png) · [After](admin-monitors-adjustments-1024-after.png) | [Before](admin-monitors-adjustments-1152-before.png) · [After](admin-monitors-adjustments-1152-after.png) |
| Material Risk Tracker | [Before](admin-management-material-risk-390-before.png) · [After](admin-management-material-risk-390-after.png) | [Before](admin-management-material-risk-1440-before.png) · [After](admin-management-material-risk-1440-after.png) | [Before](admin-management-material-risk-1024-before.png) · [After](admin-management-material-risk-1024-after.png) | [Before](admin-management-material-risk-1152-before.png) · [After](admin-management-material-risk-1152-after.png) |
| Inventory Monitor | [Before](admin-monitors-inventory-390-before.png) · [After](admin-monitors-inventory-390-after.png) | [Before](admin-monitors-inventory-1440-before.png) · [After](admin-monitors-inventory-1440-after.png) | [Before](admin-monitors-inventory-1024-before.png) · [After](admin-monitors-inventory-1024-after.png) | [Before](admin-monitors-inventory-1152-before.png) · [After](admin-monitors-inventory-1152-after.png) |

At default Chrome settings the old 1440px view already fit. At 1024px all four tables exceeded their 778px panels. Hot Calls measured 893px, Demand Adjustments 1,074px, Material Risk 877px and Inventory Monitor 1,037px. All four now measure 778px in those panels. At 390px the four panels and their contents measure 370px, with **Assign** and **Escalate** fully visible in their respective rows. At 1440px all four render native columns and use exactly 1,164px.

The shared AdminTable measures the actual content, including controls, after resizing, sorting or changing rows. It uses tighter cell padding on wide tables and reflows into labeled records when the columns would overrun the panel. Sort controls stay accessible. The protected code and currency spans remain. A long Material Audit status wraps at word boundaries. Tablet toolbar actions move below header copy so the action group cannot squeeze the title or push the filters outside the page.

## Five repairs and reproducible checks

Each browser check used a fresh fictional session as Owner. The correction tests used separate sessions from the repeated moves.

1. **More Tools opened blank workspaces.** The warehouse shell always selected a React element even when it rendered no content. It now renders the existing fallback for each legacy path. Open Warehouse Floor and expand More Tools. Visit Receive Supplier Delivery, Put Away Receipt, Pick Customer Orders, Pack & Ship Customer Orders, Formal Cycle Counts and Report a Problem. Each displayed its workspace. The legacy partial-move and trailer-receive links also rendered.
2. **Repeat Bulk Move rejected a legitimate trip.** The old identity was only the LP and destination. A new submission uses the ledger sequence, so a replay of the old token is still refused. In Move Material, move LP-A-260901 from A-BULK-01 to B-STOR-01, return it to A-BULK-01, then repeat the first trip. All three 96-piece moves posted once. The duplicate replay test passed.
3. **LP and bucket disagreement.** An adjustment could remove pieces still assigned to active LPs and reconciliation could report success. Open Adjust Inventory, choose NL-PKG-007 at A-BULK-01 and enter 96. The 168 pieces already on two LPs now block the correction and leave stock at 576. Enter 168 and the ledger records one decrease of 408. Corrections and non-LP transfers cannot silently strand labeled stock. Stored and in-transit coverage are checked separately. Existing discrepancies are flagged for investigation without rewriting custody.
4. **Inconsistent Hot Call elapsed times.** My Route and Hot Calls used different clocks. Find RO-26019 in both views. Each now displays 25 minutes. Both use the same shift timestamp for seed orders and elapsed time since creation for session orders.
5. **CC-118 could not be approved.** The fixture paired a packaging SKU and its 2,070-piece balance elsewhere with a location that did not hold it. The **seed** now resolves the dedicated SKU and balance together, keeping the missing-bucket and approval checks. As Owner, open Cycle Counts, enter 12 for CC-118, submit and approve the −1,188 variance. NL-PPE-007 at A-B01-R01-L01 went from 1,200 to 12. One correction referenced CC-118 and Approved persisted after reload. On restoring the exact obsolete pairing the system preserves the prior entry in audit and opens a fresh count for the correct SKU. It never applies the old count to a different part.

## Published verification

Sites confirmed a successful public deployment on the existing project. Fresh desktop and phone browser contexts loaded the branded HTTPS address without signing in. The live checks confirmed the introduction, reload suppression, the exact Chamber link, all four table widths and layouts, both Hot Calls action buttons, the restored receiving workspace, and the corrected CC-118 part. The full transaction exercises ran in isolated local browser sessions against the release package.

## Route checklist

The release package passed the production build, TypeScript, ESLint and 63 automated tests. Chrome checked phone first, desktop second. Pass means the seeded page rendered without horizontal page overflow, with the inspected table text and controls contained, headers clear of their descriptions, and the two long customer emails present. Both monitor sort headers were exercised. The four target tables also passed at 320, 701, 768, 1024, 1152, 1280, 1428 and 1600px. Testing used emulated browser viewports, without physical phone hardware or every possible record, role and font combination.

| Screen | Route | 390px | 1440px |
| --- | --- | --- | --- |
| Operations Command Center | `/admin` | Pass | Pass |
| Work Queue | `/admin/work-queue` | Pass | Pass |
| Route ROs / Replenishment Orders | `/admin/replenishment-orders` | Pass | Pass |
| Receiving | `/admin/receiving` | Pass | Pass |
| Fulfillment | `/admin/fulfillment` | Pass | Pass |
| Operations Exceptions | `/admin/exceptions` | Pass | Pass |
| Material Risk Tracker | `/admin/management/material-risk` | Pass | Pass |
| Supplier Shipment Tracker | `/admin/management/supplier-shipments` | Pass | Pass |
| Hot Call Monitor | `/admin/management/hot-calls` | Pass | Pass |
| RO & Dock Performance | `/admin/management/performance` | Pass | Pass |
| Exceptions & Escalations | `/admin/management/exceptions` | Pass | Pass |
| Employee Activity | `/admin/management/employee-activity` | Pass | Pass |
| Shift Pass-Down | `/admin/management/shift-passdown` | Pass | Pass |
| Downtime Events | `/admin/management/downtime` | Pass | Pass |
| Operational Cost Monitor | `/admin/management/costs` | Pass | Pass |
| Inventory Monitor | `/admin/monitors/inventory` | Pass | Pass |
| RO Monitor | `/admin/monitors/ro` | Pass | Pass |
| Demand Adjustment Monitor | `/admin/monitors/adjustments` | Pass | Pass |
| Warehouse Health | `/admin/monitors/warehouse-health` | Pass | Pass |
| Inventory | `/admin/inventory` | Pass | Pass |
| License Plate Registry | `/admin/license-plates` | Pass | Pass |
| Location Buckets | `/admin/buckets` | Pass | Pass |
| Locations | `/admin/locations` | Pass | Pass |
| Inventory Transactions | `/admin/transfers` | Pass | Pass |
| Trailers & Manifests | `/admin/trailers` | Pass | Pass |
| Inventory Control | `/admin/inventory-control` | Pass | Pass |
| Cycle Counts | `/admin/counts` | Pass | Pass |
| Purchase Replenishment | `/admin/replenishment` | Pass | Pass |
| Products | `/admin/products` | Pass | Pass |
| Suppliers | `/admin/suppliers` | Pass | Pass |
| Customers | `/admin/customers` | Pass | Pass |
| Orders | `/admin/orders` | Pass | Pass |
| Purchasing | `/admin/purchasing` | Pass | Pass |
| Team & Access | `/admin/team` | Pass | Pass |
| Reports | `/admin/reports` | Pass | Pass |
| Material Audit | `/admin/material-audit` | Pass | Pass |
| Activity & Audit | `/admin/audit` | Pass | Pass |
| Cost & Performance Settings | `/admin/management/cost-settings` | Pass | Pass |
| Website CMS | `/admin/cms` | Pass | Pass |
| Settings | `/admin/settings` | Pass | Pass |
| Command | `/admin/command` | Pass | Pass |
| Product, location & LP labels | `/admin/labels` | Pass | Pass |
| Products | `/products` | Pass | Pass |
| Warehouse Floor | `/warehouse` | Pass | Pass |

## Separate finding for Doug

**CC-117 remains untouched.** On Cycle Counts, CC-117 displays Recount with a variance and no input for a new count. The fixture points to A-A02-R02-L01 while its NL-FST-005 balance is at A-C03-R03-L01. A recount should allow a second physical entry against a valid SKU and location. The proposed follow-up is to align the fixture and allow a second count while retaining both readings and the approval requirement.
