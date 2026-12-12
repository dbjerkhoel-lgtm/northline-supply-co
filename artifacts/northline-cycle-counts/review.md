# Northline Supply Co. · Cycle counts

[Live Cycle Counts](https://northline-preview.handsinthesmoke.com/admin/counts) · [Warehouse Floor](https://northline-preview.handsinthesmoke.com/warehouse/count) · [Location Buckets](https://northline-preview.handsinthesmoke.com/admin/buckets)

Sites version 13 · 348c7baaeacd1c44daa85e0f203c3453e4335be8 · Based on version 12 and GitHub 8083c50

## CC-117 · Recount

NL-FST-005 belongs at A-C03-R03-L01. The ledger already includes the four-piece correction from 672 to 668 in MV-260818. A new reading of 668 resolves the recount and EX-207 without deducting another four pieces.

| Step | Observation | Phone | Desktop |
| --- | --- | --- | --- |
| Before · Version 12 | A-A02-R02-L01 appeared with variance −4 and no way to recount. | [390px](cc117-before-390.png) | [1440px](cc117-before-1440.png) |
| After · Version 13 preview | A-C03-R03-L01 has a quantity field and Submit Count. | [390px](cc117-after-390.png) | [1440px](cc117-after-1440.png) |
| Location Buckets | NL-FST-005 has 668 pieces on hand. | [390px](cc117-bucket-390.png) | [1440px](cc117-bucket-1440.png) |
| Counted quantity | Enter 668 and select Submit Count. | [390px](cc117-entry-390.png) | [1440px](cc117-entry-1440.png) |
| Matched · Resolved | Variance is zero. The ledger and physical balance are unchanged. | [390px](cc117-resolved-390.png) | [1440px](cc117-resolved-1440.png) |
| Warehouse Floor | After reset, submit 666. The difference of two keeps the recount open and clears the field for a new reading. | [390px](cc117-floor-390.png) | [1440px](cc117-floor-1440.png) |
| Difference · Pending approval | Submit 664. Approval posts one correction from 668 to 664. Reset restores the starting stock. | [390px](cc117-escalated-390.png) | [1440px](cc117-escalated-1440.png) |

## CC-118 · Approval in preview

The preview ran in isolated sessions. No test approvals were made on the public site.

| Step | Observation | Phone | Desktop |
| --- | --- | --- | --- |
| 1 · Check the balance | NL-PPE-007 at A-B01-R01-L01 starts with 1,200 pieces. | [390px](cc118-01-bucket-390.png) | [1440px](cc118-01-bucket-1440.png) |
| 2 · Open Cycle Counts | CC-118 starts Open with an empty quantity field. | [390px](cc118-02-open-390.png) | [1440px](cc118-02-open-1440.png) |
| 3 · Enter 12 | Use Counted quantity, then select Submit Count. | [390px](cc118-03-entered-390.png) | [1440px](cc118-03-entered-1440.png) |
| 4 · Pending approval | The difference is −1,188. Stock remains at 1,200 and no movement has posted. | [390px](cc118-04-submitted-390.png) | [1440px](cc118-04-submitted-1440.png) |
| 5 · Approve variance | Elena North approves. After reload, the status remains Approved. | [390px](cc118-05-approved-390.png) | [1440px](cc118-05-approved-1440.png) |
| 6 · Confirm 12 on hand | One adjustment, TX-261001, records the change from 1,200 to 12. The audit entry references CC-118. | [390px](cc118-06-bucket-390.png) | [1440px](cc118-06-bucket-1440.png) |
| 7 · Reset Demo | After reset and reload, CC-118 is Open again. The balance is 1,200 and the original movements are restored. | [390px](cc118-07-reset-390.png) | [1440px](cc118-07-reset-1440.png) |

## Published demo · Version 13

Fresh visits to the public admin and Warehouse Floor screens confirmed both controls and both starting balances.

| Step | Observation | Phone | Desktop |
| --- | --- | --- | --- |
| Live · Cycle Counts | CC-117 is ready for a recount at 668. CC-118 is Open at 1,200. Existing sessions keep their own progress. | [390px](live-counts-390.png) | [1440px](live-counts-1440.png) |

## Rules and verification

A matching quantity resolves the count. Differences of one or two pieces request another reading. Larger differences require approval. Both screens check the current on-hand balance. Blank entries cannot submit. An explicit zero is valid. Negative and fractional entries are rejected. The existing submission and approval permissions still apply.

The seeded recount, exception EX-207 and shift handoff now point to the same location. Returning tabs with the original incorrect CC-117 fixture get a one-time repair logged in the audit history. Existing CC-118 work stays intact.

All 66 tests passed. TypeScript, ESLint and the production build passed. Chrome checks ran at 390 × 940 with touch emulation and 1440 × 960 on desktop. No physical phone was used. The preview checks included restricted roles, approval, reload, reset and repair of the original version 12 session. Live checks were read-only.
