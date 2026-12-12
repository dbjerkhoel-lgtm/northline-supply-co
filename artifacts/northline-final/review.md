# Northline final preview

[Open the local homepage](http://127.0.0.1:31042/) or [Operations Command Center](http://127.0.0.1:31042/admin). From the project checkout, the preview command is `npm run dev -- --port 31042`. This is the fictional Northline demonstration. Production is awaiting Doug’s sign-off.

## Floor replay

The three selectors show different schematic layouts of Warehouse A. The shared nine-move shift keeps its place when a visitor changes views. Each view reconciles its own stock, accounting for movements across the selected zone boundaries. These views share some zones and their counts should be read individually.

| Floor view | Opening | Pieces in | Pieces out | Closing | Variance |
| --- | ---: | ---: | ---: | ---: | ---: |
| D01 Receiving & Aisle A | 3,102 | 120 | 60 | 3,162 | 0 |
| D02 Reserve & Pick Aisles | 29,880 | 0 | 132 | 29,748 | 0 |
| D03 Packing & Dispatch | 26,000 | 228 | 120 | 26,108 | 0 |

The route draws in horizontal and vertical floor segments through travel lanes and cross-aisles, with different crossings for repeated dock receipts. Tests verified all 27 routes, across nine replay moves in three views, reached their recorded endpoints without crossing storage obstacles. All 56,048 pieces in the modeled network reconciled throughout the replay.

The inventory callouts have a reserved area below the readout and keep their distance from one another. The rendered callouts cleared both **SCANNING REPLAY ZONES** and **ZERO VARIANCE** in all three views at 390px and 1440px. The view selectors measured at least 44px high. Enter and Space selected a view. The live shift reached the reconciliation lock, and all three selected views showed zero pieces difference at both widths.

| Capture | 390px | 1440px |
| --- | --- | --- |
| Receiving & Aisle A | [Phone](floor-390-D01.png) | [Desktop](floor-1440-D01.png) |
| Reserve & Pick Aisles | [Phone](floor-390-D02.png) | [Desktop](floor-1440-D02.png) |
| Packing & Dispatch | [Phone](floor-390-D03.png) | [Desktop](floor-1440-D03.png) |
| Reconciliation lock | [Phone](floor-390-reconciled.png) | [Desktop](floor-1440-reconciled.png) |

## Admin presentation

| Usability issue | Presentation change |
| --- | --- |
| Phone navigation and switches required sideways scrolling. | Existing links wrap in the same order. Route-specific navigation visibility is preserved. |
| Wide tables and a few forms extended beyond the phone viewport. | Rows stack into labeled fields and inputs wrap. Desktop keeps columns, sticky monitor headers, and dense rows. |
| Short action links and tight controls were hard to tap. | Interactive controls have more room, including existing record links and drawer actions. Phone form fields use 16px text. |
| Old admin surfaces used a different visual identity. | Navy shells, cyan and violet readouts, visible focus rings, and pale data surfaces carry the Northline palette through the admin. |

| Admin screen | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Operations Command Center | [390px](admin-390-before.png) | [390px](admin-390-after.png) | [1440px](admin-1440-before.png) | [1440px](admin-1440-after.png) |
| Inventory Monitor | [390px](inventory-390-before.png) | [390px](inventory-390-after.png) | [1440px](inventory-1440-before.png) | [1440px](inventory-1440-after.png) |

### Before and after task check

Compared the rendered controls on all 42 existing admin routes at 390px. The baseline and remodel had the same control sequence, labels, link destinations, selector options, and enabled or disabled states. The final admin sweep at 390px and 1440px found no horizontal scroll regions on the audited route layouts. The visible phone buttons, links, fields, and disclosure controls measured at least 44px high. Checkboxes keep their native affordance inside larger tappable labels.

Replayed 33 admin task paths in the fictional browser session with the same action sequences. The walkthrough covered inventory search, sort and details, warehouse health details, Standard RO and Hot Call creation, cancellation, assignment, hold and release, inventory adjustment, count submission and approval, locations, purchase drafts, order allocation and dispatch, product visibility and featured placement, owner preview, permission editing, risk escalation, supplier and exception drawers, exception resolution, trailer history, audit filtering, receiving navigation, CMS draft and publish, cost and downtime controls, shift pass-down, and Reset Demo. The tested paths kept their step counts. Cycle count approval hit the same pre-existing data problem in both versions.

Admin presentation is isolated to CSS. The admin screen sources, action handlers, inventory engine, seed data, routing rules, permissions, thresholds, and deployment settings match the starting checkout. TypeScript, ESLint, production build, and all 56 automated tests passed.

The browser checks used Chromium viewport emulation. Physical-device timings, native print and file-picker interactions, and every role or record-state permutation remain outside this check.

## Behavior bugs for Doug’s ruling

The [previous behavior log](../northline-future/review.md#behavior-bug-log-for-doug) remains open for the legacy More Tools blank screen, repeat Bulk Move token, LP versus bucket reconciliation, and inconsistent elapsed times.

| New finding | Observed | Expected | Proposed fix for Doug’s ruling |
| --- | --- | --- | --- |
| Seeded cycle count `CC-118` cannot be approved | As Owner, enter 12 pieces for `CC-118` and submit. Selecting **APPROVE VARIANCE -2058** shows **The counted bucket no longer exists**. The count remains pending in both layouts. The seed uses the first matching SKU’s quantity while the count points to `A-B01-R01-L01`. | The seeded count identifies a valid SKU and location bucket and can post an authorized correction through the existing ledger. | Align the fixture’s SKU, location, and expected pieces with the same authoritative bucket. Keep the missing-bucket guard. |
