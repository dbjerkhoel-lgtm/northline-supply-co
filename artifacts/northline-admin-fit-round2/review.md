# Northline admin fit, round 2

[Open the local admin preview](http://127.0.0.1:31042/admin). The before captures use `7edeeb2`, which includes round 1 at `60806e0` and the later management-tab repair. This pass is preview only.

## Fit changes

- The shared management and monitor headers give the title and introduction their own lines and room to grow. The action area has space for the complete labels and moves below the copy on phones.
- `AdminTable` keeps the native table, row, header, cell, and control elements. It preserves whole words in text, keeps hyphenated identifiers and currency amounts together, and sizes columns to fit their content. Sort and action labels stay on one line. A table can scroll within its own region when its content needs more width.
- The Inventory Monitor's full search placeholder and Shift Pass-Down's full **Next action** value can wrap within their existing field boxes. The fields still use native single-line inputs when editing.
- The Customers cards wrap complete addresses, including `orders@crestlinepropertycare.example.test` and `orders@fieldstonemaintenance.example.test`. Trailers displays `IN-TRANSIT: Warehouse A` in the position label and formats the same text in history. The stored identifiers are unchanged.
- The Products category filter keeps the full `All 72` count inside the button. The Warehouse Floor counter has room to show `4 ACTIVE ROS`.
- The management tab strip, Orders and Fulfillment tracking links, and Shift Pass-Down counts retain their earlier fixes. The public hologram and the five logged behavior issues, including `CC-118`, are outside this pass.

## Browser verification

Pass means the rendered route fit the viewport at that width, with clear page headers, unsplit table tokens, and single-line action labels in the checked state. The page itself had no horizontal scrolling. Wide tables can scroll locally.

The additional 1428px spot check passed for RO & Dock Performance, Downtime, Material Risk, Supplier Shipments, Hot Calls, Exceptions & Escalations, Employee Activity, Operational Cost, Inventory Monitor, Demand Adjustments, and Transactions. The five named content checks at both required widths covered the two long customer addresses, the Products category count, the Warehouse Floor count, the Inventory Monitor placeholder, and the Shift Pass-Down value. Trailer 4407's position label was also checked.

TypeScript, ESLint, the production build, and all 56 tests passed. The browser checks used viewport emulation and the existing seeded demo states.

## All 42 admin routes

The screenshot links pair the same area before and after at each width. Suppliers and Activity & Audit were checked at both widths and had no presentation changes.

| Screen | Route | 390px fit | 1440px fit | 390px screenshots | 1440px screenshots |
| --- | --- | --- | --- | --- | --- |
| Operations Command Center | `/admin` | Pass | Pass | [Before](admin-390-before.jpg) · [After](admin-390-after.jpg) | [Before](admin-1440-before.jpg) · [After](admin-1440-after.jpg) |
| Work Queue | `/admin/work-queue` | Pass | Pass | [Before](admin-work-queue-390-before.jpg) · [After](admin-work-queue-390-after.jpg) | [Before](admin-work-queue-1440-before.jpg) · [After](admin-work-queue-1440-after.jpg) |
| Route ROs / Replenishment Orders | `/admin/replenishment-orders` | Pass | Pass | [Before](admin-replenishment-orders-390-before.jpg) · [After](admin-replenishment-orders-390-after.jpg) | [Before](admin-replenishment-orders-1440-before.jpg) · [After](admin-replenishment-orders-1440-after.jpg) |
| Receiving | `/admin/receiving` | Pass | Pass | [Before](admin-receiving-390-before.jpg) · [After](admin-receiving-390-after.jpg) | [Before](admin-receiving-1440-before.jpg) · [After](admin-receiving-1440-after.jpg) |
| Fulfillment | `/admin/fulfillment` | Pass | Pass | [Before](admin-fulfillment-390-before.jpg) · [After](admin-fulfillment-390-after.jpg) | [Before](admin-fulfillment-1440-before.jpg) · [After](admin-fulfillment-1440-after.jpg) |
| Operations Exceptions | `/admin/exceptions` | Pass | Pass | [Before](admin-exceptions-390-before.jpg) · [After](admin-exceptions-390-after.jpg) | [Before](admin-exceptions-1440-before.jpg) · [After](admin-exceptions-1440-after.jpg) |
| Material Risk Tracker | `/admin/management/material-risk` | Pass | Pass | [Before](admin-management-material-risk-390-before.jpg) · [After](admin-management-material-risk-390-after.jpg) | [Before](admin-management-material-risk-1440-before.jpg) · [After](admin-management-material-risk-1440-after.jpg) |
| Supplier Shipment Tracker | `/admin/management/supplier-shipments` | Pass | Pass | [Before](admin-management-supplier-shipments-390-before.jpg) · [After](admin-management-supplier-shipments-390-after.jpg) | [Before](admin-management-supplier-shipments-1440-before.jpg) · [After](admin-management-supplier-shipments-1440-after.jpg) |
| Hot Call Monitor | `/admin/management/hot-calls` | Pass | Pass | [Before](admin-management-hot-calls-390-before.jpg) · [After](admin-management-hot-calls-390-after.jpg) | [Before](admin-management-hot-calls-1440-before.jpg) · [After](admin-management-hot-calls-1440-after.jpg) |
| RO & Dock Performance | `/admin/management/performance` | Pass | Pass | [Before](admin-management-performance-390-before.jpg) · [After](admin-management-performance-390-after.jpg) | [Before](admin-management-performance-1440-before.jpg) · [After](admin-management-performance-1440-after.jpg) |
| Exceptions & Escalations | `/admin/management/exceptions` | Pass | Pass | [Before](admin-management-exceptions-390-before.jpg) · [After](admin-management-exceptions-390-after.jpg) | [Before](admin-management-exceptions-1440-before.jpg) · [After](admin-management-exceptions-1440-after.jpg) |
| Employee Activity | `/admin/management/employee-activity` | Pass | Pass | [Before](admin-management-employee-activity-390-before.jpg) · [After](admin-management-employee-activity-390-after.jpg) | [Before](admin-management-employee-activity-1440-before.jpg) · [After](admin-management-employee-activity-1440-after.jpg) |
| Shift Pass-Down | `/admin/management/shift-passdown` | Pass | Pass | [Before](admin-management-shift-passdown-390-before.jpg) · [After](admin-management-shift-passdown-390-after.jpg) | [Before](admin-management-shift-passdown-1440-before.jpg) · [After](admin-management-shift-passdown-1440-after.jpg) |
| Downtime Events | `/admin/management/downtime` | Pass | Pass | [Before](admin-management-downtime-390-before.jpg) · [After](admin-management-downtime-390-after.jpg) | [Before](admin-management-downtime-1440-before.jpg) · [After](admin-management-downtime-1440-after.jpg) |
| Operational Cost Monitor | `/admin/management/costs` | Pass | Pass | [Before](admin-management-costs-390-before.jpg) · [After](admin-management-costs-390-after.jpg) | [Before](admin-management-costs-1440-before.jpg) · [After](admin-management-costs-1440-after.jpg) |
| Inventory Monitor | `/admin/monitors/inventory` | Pass | Pass | [Before](admin-monitors-inventory-390-before.jpg) · [After](admin-monitors-inventory-390-after.jpg) | [Before](admin-monitors-inventory-1440-before.jpg) · [After](admin-monitors-inventory-1440-after.jpg) |
| RO Monitor | `/admin/monitors/ro` | Pass | Pass | [Before](admin-monitors-ro-390-before.jpg) · [After](admin-monitors-ro-390-after.jpg) | [Before](admin-monitors-ro-1440-before.jpg) · [After](admin-monitors-ro-1440-after.jpg) |
| Demand Adjustment Monitor | `/admin/monitors/adjustments` | Pass | Pass | [Before](admin-monitors-adjustments-390-before.jpg) · [After](admin-monitors-adjustments-390-after.jpg) | [Before](admin-monitors-adjustments-1440-before.jpg) · [After](admin-monitors-adjustments-1440-after.jpg) |
| Warehouse Health | `/admin/monitors/warehouse-health` | Pass | Pass | [Before](admin-monitors-warehouse-health-390-before.jpg) · [After](admin-monitors-warehouse-health-390-after.jpg) | [Before](admin-monitors-warehouse-health-1440-before.jpg) · [After](admin-monitors-warehouse-health-1440-after.jpg) |
| Inventory | `/admin/inventory` | Pass | Pass | [Before](admin-inventory-390-before.jpg) · [After](admin-inventory-390-after.jpg) | [Before](admin-inventory-1440-before.jpg) · [After](admin-inventory-1440-after.jpg) |
| License Plate Registry | `/admin/license-plates` | Pass | Pass | [Before](admin-license-plates-390-before.jpg) · [After](admin-license-plates-390-after.jpg) | [Before](admin-license-plates-1440-before.jpg) · [After](admin-license-plates-1440-after.jpg) |
| Location Buckets | `/admin/buckets` | Pass | Pass | [Before](admin-buckets-390-before.jpg) · [After](admin-buckets-390-after.jpg) | [Before](admin-buckets-1440-before.jpg) · [After](admin-buckets-1440-after.jpg) |
| Locations | `/admin/locations` | Pass | Pass | [Before](admin-locations-390-before.jpg) · [After](admin-locations-390-after.jpg) | [Before](admin-locations-1440-before.jpg) · [After](admin-locations-1440-after.jpg) |
| Inventory Transactions | `/admin/transfers` | Pass | Pass | [Before](admin-transfers-390-before.jpg) · [After](admin-transfers-390-after.jpg) | [Before](admin-transfers-1440-before.jpg) · [After](admin-transfers-1440-after.jpg) |
| Trailers & Manifests | `/admin/trailers` | Pass | Pass | [Before](admin-trailers-390-before.jpg) · [After](admin-trailers-390-after.jpg) | [Before](admin-trailers-1440-before.jpg) · [After](admin-trailers-1440-after.jpg) |
| Inventory Control | `/admin/inventory-control` | Pass | Pass | [Before](admin-inventory-control-390-before.jpg) · [After](admin-inventory-control-390-after.jpg) | [Before](admin-inventory-control-1440-before.jpg) · [After](admin-inventory-control-1440-after.jpg) |
| Cycle Counts | `/admin/counts` | Pass | Pass | [Before](admin-counts-390-before.jpg) · [After](admin-counts-390-after.jpg) | [Before](admin-counts-1440-before.jpg) · [After](admin-counts-1440-after.jpg) |
| Purchase Replenishment | `/admin/replenishment` | Pass | Pass | [Before](admin-replenishment-390-before.jpg) · [After](admin-replenishment-390-after.jpg) | [Before](admin-replenishment-1440-before.jpg) · [After](admin-replenishment-1440-after.jpg) |
| Products | `/admin/products` | Pass | Pass | [Before](admin-products-390-before.jpg) · [After](admin-products-390-after.jpg) | [Before](admin-products-1440-before.jpg) · [After](admin-products-1440-after.jpg) |
| Suppliers | `/admin/suppliers` | Pass | Pass | Unchanged | Unchanged |
| Customers | `/admin/customers` | Pass | Pass | [Before](admin-customers-390-before.jpg) · [After](admin-customers-390-after.jpg) | [Before](admin-customers-1440-before.jpg) · [After](admin-customers-1440-after.jpg) |
| Orders | `/admin/orders` | Pass | Pass | [Before](admin-orders-390-before.jpg) · [After](admin-orders-390-after.jpg) | [Before](admin-orders-1440-before.jpg) · [After](admin-orders-1440-after.jpg) |
| Purchasing | `/admin/purchasing` | Pass | Pass | [Before](admin-purchasing-390-before.jpg) · [After](admin-purchasing-390-after.jpg) | [Before](admin-purchasing-1440-before.jpg) · [After](admin-purchasing-1440-after.jpg) |
| Team & Access | `/admin/team` | Pass | Pass | [Before](admin-team-390-before.jpg) · [After](admin-team-390-after.jpg) | [Before](admin-team-1440-before.jpg) · [After](admin-team-1440-after.jpg) |
| Reports | `/admin/reports` | Pass | Pass | [Before](admin-reports-390-before.jpg) · [After](admin-reports-390-after.jpg) | [Before](admin-reports-1440-before.jpg) · [After](admin-reports-1440-after.jpg) |
| Material Audit | `/admin/material-audit` | Pass | Pass | [Before](admin-material-audit-390-before.jpg) · [After](admin-material-audit-390-after.jpg) | [Before](admin-material-audit-1440-before.jpg) · [After](admin-material-audit-1440-after.jpg) |
| Activity & Audit | `/admin/audit` | Pass | Pass | Unchanged | Unchanged |
| Cost & Performance Settings | `/admin/management/cost-settings` | Pass | Pass | [Before](admin-management-cost-settings-390-before.jpg) · [After](admin-management-cost-settings-390-after.jpg) | [Before](admin-management-cost-settings-1440-before.jpg) · [After](admin-management-cost-settings-1440-after.jpg) |
| Website CMS | `/admin/cms` | Pass | Pass | [Before](admin-cms-390-before.jpg) · [After](admin-cms-390-after.jpg) | [Before](admin-cms-1440-before.jpg) · [After](admin-cms-1440-after.jpg) |
| Settings | `/admin/settings` | Pass | Pass | [Before](admin-settings-390-before.jpg) · [After](admin-settings-390-after.jpg) | [Before](admin-settings-1440-before.jpg) · [After](admin-settings-1440-after.jpg) |
| Command | `/admin/command` | Pass | Pass | [Before](admin-command-390-before.jpg) · [After](admin-command-390-after.jpg) | [Before](admin-command-1440-before.jpg) · [After](admin-command-1440-after.jpg) |
| Product, location & LP labels | `/admin/labels` | Pass | Pass | [Before](admin-labels-390-before.jpg) · [After](admin-labels-390-after.jpg) | [Before](admin-labels-1440-before.jpg) · [After](admin-labels-1440-after.jpg) |

## Public follow-up

| Screen | Route | 390px fit | 1440px fit | 390px screenshots | 1440px screenshots |
| --- | --- | --- | --- | --- | --- |
| Products | `/products` | Pass | Pass | [Before](products-390-before.jpg) · [After](products-390-after.jpg) | [Before](products-1440-before.jpg) · [After](products-1440-after.jpg) |
| Warehouse Floor | `/warehouse` | Pass | Pass | [Before](warehouse-390-before.jpg) · [After](warehouse-390-after.jpg) | [Before](warehouse-1440-before.jpg) · [After](warehouse-1440-after.jpg) |
