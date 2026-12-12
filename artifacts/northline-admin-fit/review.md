# Northline admin fit sweep

[Open the local admin preview](http://127.0.0.1:31042/admin). The comparison starts at commit `3e4330c`. Production is awaiting Doug’s sign-off.

## What changed

The screenshot pairs show the affected section and the width where it needed work. Route ROs is shown with the existing cancel disclosure open. Website CMS is shown with a long, unsaved preview draft.

| Screen | Fit problem and correction | 390px | 1440px |
| --- | --- | --- | --- |
| Locations | **Add Location** broke across individual letters beside the heading. The existing action sits below the heading and description on phones. | [Before](locations-390-before.png) · [After](locations-390-after.png) | Clean |
| Purchasing | **New Draft PO** broke across individual letters. The action has its own line below the heading on phones. | [Before](purchasing-390-before.png) · [After](purchasing-390-after.png) | Clean |
| Product, location & LP labels | **Print Labels** broke across individual letters beside the long heading. It has its own line on phones. | [Before](labels-390-before.png) · [After](labels-390-after.png) | Clean |
| Replenishment Orders | The open cancellation form cut off the seeded reason. The phone form spans the row, and the open desktop Controls column gives the input enough space. | [Before](route-ros-390-before.png) · [After](route-ros-390-after.png) | [Before](route-ros-1440-before.png) · [After](route-ros-1440-after.png) |
| Inventory Monitor | **Warehouse** and **Unassigned** broke mid-word on desktop. The phone switcher left an empty strip and the search hint clipped. Columns preserve whole labels, the switcher uses two equal columns, and the existing hint fits. | [Before](inventory-monitor-390-before.png) · [After](inventory-monitor-390-after.png) | [Before](inventory-monitor-1440-before.png) · [After](inventory-monitor-1440-after.png) |
| RO Monitor | Desktop headers and record identifiers broke into fragments. Rebalanced cell spacing keeps IDs, locations, and priority values together. The phone switcher and search hint use the same spacing as Inventory Monitor. | [Before](ro-monitor-390-before.png) · [After](ro-monitor-390-after.png) | [Before](ro-monitor-1440-before.png) · [After](ro-monitor-1440-after.png) |
| Demand Adjustment Monitor | **Adjustment** and **Warehouse** broke mid-word on desktop. Headers wrap between words, and the phone switcher no longer leaves a partial final row. | [Before](adjustment-monitor-390-before.png) · [After](adjustment-monitor-390-after.png) | [Before](adjustment-monitor-1440-before.png) · [After](adjustment-monitor-1440-after.png) |
| Warehouse Health | The fourth phone switcher link sat alone. The four links now fill a two-by-two grid in their existing order. | [Before](warehouse-health-390-before.png) · [After](warehouse-health-390-after.png) | Clean |
| Shift Pass-Down | White counts and labels disappeared against white cards. The six summary cards use dark readable text and retain their existing values. | [Before](pass-down-390-before.png) · [After](pass-down-390-after.png) | [Before](pass-down-1440-before.png) · [After](pass-down-1440-after.png) |
| Operational Cost | The desktop description field cut off its seeded text. It receives a wider track within the same form. | Clean | [Before](costs-1440-before.png) · [After](costs-1440-after.png) |
| Products | The two phone actions crowded into the left half of each card. The pair now shares a full-width row with a gap between buttons. | [Before](products-390-before.png) · [After](products-390-after.png) | Clean |
| Orders | Tracking touched the neighboring action on desktop and its arrow wrapped on its own line. The link and arrow stay together on a separate line with space after the action. | [Before](orders-390-before.png) · [After](orders-390-after.png) | [Before](orders-1440-before.png) · [After](orders-1440-after.png) |
| Fulfillment | The same action and tracking collision appeared under this route. The tracking link has its own space here as well. | [Before](fulfillment-390-before.png) · [After](fulfillment-390-after.png) | [Before](fulfillment-1440-before.png) · [After](fulfillment-1440-after.png) |
| Cycle Counts | The phone entry controls squeezed into half the card. The desktop input was far from its submit button. The phone fields stack, and the desktop input and action sit together. | [Before](counts-390-before.png) · [After](counts-390-after.png) | [Before](counts-1440-before.png) · [After](counts-1440-after.png) |
| Website CMS | A long draft headline was cut off above the phone preview image. The preview copy participates in the layout, so the image panel expands to fit it. | [Before](cms-draft-390-before.png) · [After](cms-draft-390-after.png) | [Before](cms-draft-1440-before.png) · [After](cms-draft-1440-after.png) |

## Already clean at both widths

- Command (`/admin` and `/admin/command`), Work Queue, Receiving, and Exceptions.
- Material Risk Tracker, Supplier Shipment Tracker, Hot Call Monitor, RO & Dock Performance, Exceptions & Escalations, Employee Activity, Downtime Events, and Cost & Performance Settings.
- Inventory, License Plate Registry, Location Buckets, Inventory Transactions, Trailers & Manifests, Inventory Control, and Purchase Replenishment (`/admin/replenishment`).
- Suppliers, Customers, Team & Access, Reports, Material Audit, Activity & Audit, and Session Control.

## Verification

- Opened all 42 admin routes before and after at 390px and 1440px. Checked viewport and content widths, text bounds, and collision candidates. Found no horizontal scrolling on the final route layouts. Reopened seven inventory and management detail panels at each width. Confirmed the expanded cancellation form and long CMS draft fit their containers. The monitor tables retain their vertical scrolling and pager boundaries.
- The control comparison matched on every route at both widths, including control order, labels, destinations, available options, visibility, and disabled state. The code diff is confined to admin CSS. The public replay and the five logged behavior issues, including `CC-118`, are outside this pass.
- TypeScript, ESLint, the production build, and all 56 tests passed. Browser verification used viewport emulation and sampled existing demo states.
