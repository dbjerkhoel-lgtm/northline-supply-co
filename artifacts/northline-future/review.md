# Northline public revamp

Doug’s local preview runs at [127.0.0.1:31042](http://127.0.0.1:31042/). From this checkout, start it again with `npm run dev -- --port 31042`.

- [Phone screenshot](phone-390.jpg) shows the reconciliation lock at a 390px browser viewport.
- [Desktop screenshot](desktop-1440.jpg) shows the outbound staging path and active dispatch bay at a 1440px browser viewport.
- [Phone motion recording](phone-motion.webm) captures 24.4 seconds with 220 sampled frames of the actual preview, encoded at 15 fps to retain the capture timing. The recording starts mid-shift and includes the reconciliation lock and replay restart. It has no audio.

## What Doug can review

The public homepage puts an interactive schematic of Warehouse A alongside the existing Northline wholesale offer. Projected trailer receipts, picks, drops, and outbound staging drive light trails, dock states, zone counts, and the reconciliation readout. The first four content sections assemble as they come into view. The map responds to the pointer on desktop and to touch and scrolling on phones. The replay includes pause, restart, and links from zone counts to existing inventory records.

The public palette pairs cyan and violet with midnight blue. The existing catalog, services, information pages, quote and tracking entry points follow the same palette. The site identifies the replay and the business as fictional. The replay reads the seed records and runs in its own presentation state. Its nine modeled moves conserve 56,048 tracked pieces and produce a calculated variance of zero. The count covers the modeled network while the schematic depicts Warehouse A. Outbound activity depicts staging within that network.

## Verification

- Rendered browser review at 390 × 844 and 1440 × 900. At 390px, document width matched the available content width with no horizontal page overflow. The replay buttons measured 44px high and the four homepage action links measured 46px high.
- The capture recorded changing counts and replay percentage, active movement and dock states, and the ZERO VARIANCE lock. Browser inspection confirmed the section reveal and desktop pointer response. Phone checks used viewport emulation. Physical phone performance remains unmeasured.
- TypeScript, ESLint, production build, and 50 tests passed. Two tests cover replay conservation, movement boundaries, and the source record references.
- The warehouse engine, admin actions and rules, and session data files match the starting commit. This is a private GitHub source update awaiting Doug’s production decision.

## Behavior bug log for Doug

The [earlier remodel report](../northline-remodel/review.html) records four existing issues. This pass changed none of those behaviors.

| Issue | Observed | Expected and proposed fix |
| --- | --- | --- |
| Warehouse More Tools | Legacy paths such as Receive and Put Away resolve to a warehouse shell with an empty workspace. The existing React element prevents the legacy fallback from being selected. | Render the selected workspace. Route the supported V3 paths explicitly and keep the legacy dispatch for the remaining tools. |
| Repeat Bulk Move | Moving the same LP A → B → A, then A → B again, rejects the final move as already processed. | Accept a new movement and still reject retries of the same submission. Give each new submission its own token. |
| LP and bucket reconciliation | An authorized adjustment reduced an affected bucket to 96 pieces while active LPs still represented 168. The monitor showed 168 and reconciliation reported success. | Inventory views should agree. Choose how to reconcile LP-associated quantities before enforcing a correction rule, and report any remaining mismatch. |
| Elapsed time | My Route uses the current clock while Hot Call Monitor uses the fixed demo clock, yielding different ages for the same order. | Display consistent elapsed time across both views. Choose one demo clock and use it in both places. |
