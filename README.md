# NORTHLINE SUPPLY CO.

**INVENTORY. MOVEMENT. CONTROL.**

NORTHLINE is a fictional wholesale distributor and interactive warehouse operations showcase built by Hands in the Smoke. It is the fourth HITS business demonstration, in the Warehouse & Logistics Systems category. It is not a real company or a paying client implementation.

Live demonstration: **https://northline-preview.handsinthesmoke.com/**

The storefront, Warehouse Floor, and Operations Command Center share a connected synthetic dataset. Visitors can explore the demonstration without a real administrative account. Changes belong to the browser tab's session; no real orders, payments, emails, purchase orders, or shipments are sent.

## What the project does

- Public wholesale storefront with 72 fictional products, category browsing, search, quote building, and order tracking.
- Warehouse Floor with My Route Pick/Drop, material discovery, full and partial LP moves, trailer moves, LP creation, and permission-controlled physical adjustments.
- Dock Monitor with trailer check-in, manifests, partial/full unloading, loading, live dwell, and departure confirmation.
- An authoritative inventory engine using SKU/location buckets for quantities and license plates (LPs) for physical handling units, custody, and parent/child lineage.
- Standard replenishment orders (ROs), Min/Max suggestions, Hot Calls, assignments, cancellations, exceptions, and authorized overrides.
- Operational monitors for inventory, ROs, demand adjustments, and warehouse health, with history, filtering, sorting, print layouts, and CSV exports.
- Management views for material risks, supplier shipments, performance, employee activity, shift pass-down, downtime, and separated actual/estimated operational costs.
- Synthetic role previews, permission enforcement within demo actions, product/website CMS demonstrations, labels, and Reset Demo.

The demo supports camera scanning where the browser supports it and provides manual entry and existing-record suggestions. Camera access is requested only by an explicit scan action.

## Current source status

This repository includes the local visual/mobile remodel following the last published Sites Version 10. The remodel changes presentation and table-cell labels; it has **not been deployed**. Its 390px/1440px rendered review and before/after screenshots remain pending because browser inspection was unavailable during that pass.

The existing behavioral issues discovered during that work were documented rather than silently fixed. They include blank legacy More Tools workspaces, repeated legitimate Bulk Move rejection, an LP/bucket discrepancy after a physical adjustment, and inconsistent elapsed-time clocks. See the [local remodel report and bug log](artifacts/northline-remodel/review.html) for evidence and proposed fixes awaiting owner decisions. The demonstration should not be described as production warehouse software.

## Technology

- TypeScript, React 19, and Next.js-compatible App Router components.
- Vinext and Vite for local development and builds.
- ChatGPT Sites hosting with a Cloudflare Worker deployment target.
- CSS presentation layers and Lucide icons; existing local fictional warehouse imagery.
- Node's test runner through `tsx`, TypeScript, and ESLint for checks.
- Optional Drizzle/Cloudflare D1 scaffolding is included, but the current hosting manifest has **no D1 or R2 binding**. Operational demo state uses `sessionStorage`.

The public custom hostname and the original Sites hostname serve the existing hosted project. This GitHub repository backs up and versions the source; pushing to GitHub does not deploy the Site.

## Run locally

Requirements: Node.js **22.13 or later**, npm, and Git.

```sh
npm ci
npm run dev
```

Open the loopback URL printed by the development server (normally port 5173). To select a port:

```sh
npm run dev -- --port 31041
```

Use fictional information in the forms. Demo edits live in the current tab's session storage and are not shared with other visitors. Reset Demo restores that tab's connected baseline. Browser storage is scoped to each hostname, so local preview and the public hostnames have separate sessions.

## Validate and build

```sh
npm test
npx tsc --noEmit --incremental false
npm run lint
npm run build
```

Preview the built Worker locally with `npm start`. This does not publish it. For the current presentation-only pass, also run:

```sh
node scripts/verify-presentation-only.mjs
```

That guard compares protected engine/data/configuration files and the presentation-only JSX changes against the pre-remodel commit. It is specific to the current visual pass; revisit its baseline only with an explicitly approved change of scope.

## Project map

| Path | Purpose |
| --- | --- |
| `app/demo-data.ts` | Connected fictional seed records and types |
| `app/demo-context.tsx` | Per-tab state, demo actions, role checks, and audit integration |
| `app/inventory-engine.ts` | Authoritative inventory transactions and reconciliation |
| `app/warehouse-v3.tsx` | Warehouse Floor workspaces |
| `app/operational-monitors.tsx` | Inventory, RO, adjustment, and health monitors |
| `app/management-center.tsx` | Supervisor/owner management views |
| `app/site-app.tsx` | Public storefront, route dispatch, and remaining admin screens |
| `app/*-remodel.css` | Local visual/mobile presentation changes |
| `tests/` | Inventory, monitor, and management regression tests |
| `public/` | Local images and other public assets |
| `.openai/hosting.json` | Existing Sites identity and optional storage bindings; no secrets |
| `docs/sites-runtime.md` | Detailed runtime, preview, optional authentication, and build reference |

## Security and maintenance

Keep this repository private. Never commit real customer/client data, credentials, tokens, private keys, local environment files, browser sessions, database dumps, or operational exports. `.gitignore` excludes these common locations and file types, along with dependencies and generated output. Review staged files and Git history before pushing; ignore rules do not remove already tracked material.

The Owner/employee selector is a synthetic role preview for a public demonstration. It is not real authentication and must not be used to protect real business data. Actual Sites administration remains controlled by the hosting account.

Preserve the inventory engine, permissions, configuration, terminology, and workflow behavior during visual work. Log behavioral bugs separately and obtain the owner's ruling before changing them. Website deployment requires separate authorization.

At the end of each completed piece of work, review and validate the changes, commit them, and push to the private GitHub remote. Preserve an accurate record of unfinished verification rather than describing it as passed.
