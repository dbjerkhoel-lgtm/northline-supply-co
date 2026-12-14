# Northline desktop Command landing

Counter item db4a8ec9-3bdd-49ce-a35c-f8337fc95fa5.

Based on live version 16 and GitHub 7dac252.
Saved Sites version 17, source ea5ad870d07ae71e11ed85815e7e845188bdf3d4.
Doug explicitly approved saved version 17. Publication succeeded on the existing Northline public Site.
Live admin https://northline-preview.handsinthesmoke.com/admin .
Deployment appgdep_6b1ff916ba2481919bfade2c9c564fbb.
Implementation GitHub commit 104705c9d3c3e2256b566f49c7da1c1407eb1b8b.

## Changes

Removed the duplicate process-directory component and its landing-page render.
The desktop Command landing now leads with the existing next-24-hours dashboard, KPI readouts and operational summaries.
The management tab strip is hidden on desktop Command landing only, including its /admin/command alias.
Full role navigation lives in the sidebar.
Existing actionable KPI and operational record links remain available.
Associates see the existing Work Queue component on the desktop landing, as they already did on phones.

The version 14 role-list function is unchanged.
The mobile shell source and CSS are unchanged.
No process page, setting, permission, transaction or inventory record changed.
The existing performance page still shows its management tab strip.

## Rendered comparison

Desktop was tested at 1440 by 844. Phone was tested at 390 by 844.
Every role's desktop navigation label occurs exactly once among visible link labels.
All seven phone screenshot files match live version 16 byte for byte.

| Person | Role | Sidebar entries | Desktop before | Desktop after | Phone after |
| --- | --- | --- | --- | --- | --- |
| Elena North | Owner | 41 | [Version 16](before-1-1440.png) | [Preview](preview-1-1440.png) | [Identical to v16](preview-1-390.png) |
| Rina Patel | Warehouse Manager | 41 | [Version 16](before-2-1440.png) | [Preview](preview-2-1440.png) | [Identical to v16](preview-2-390.png) |
| Avery Moss | Inventory Controller | 23 | [Version 16](before-3-1440.png) | [Preview](preview-3-1440.png) | [Identical to v16](preview-3-390.png) |
| Maya Chen | Receiver | 2 | [Version 16](before-4-1440.png) | [Preview](preview-4-1440.png) | [Identical to v16](preview-4-390.png) |
| Nia Cole | Picker/Packer | 2 | [Version 16](before-5-1440.png) | [Preview](preview-5-1440.png) | [Identical to v16](preview-5-390.png) |
| Theo Grant | Picker/Packer | 2 | [Version 16](before-6-1440.png) | [Preview](preview-6-1440.png) | [Identical to v16](preview-6-390.png) |
| Sam Lee | Viewer | 20 | [Version 16](before-7-1440.png) | [Preview](preview-7-1440.png) | [Identical to v16](preview-7-390.png) |

## Executed checks

All seven sidebar href lists match the captured version 14 role lists exactly.
The duplicate directory is absent from the rendered document.
The current work heading appears within the first 250px of the desktop landing.
No horizontal page overflow occurred at either tested width.
All 41 destinations opened through actual desktop sidebar clicks.
The management tab strip remains visible on /admin/management/performance.
Mobile More still exposes exactly the same full role list.
Mobile More opens and closes through Escape and the close button.
All seven mobile screenshots are byte-identical to the live version 16 baseline.
All 69 automated tests, TypeScript, source ESLint and production build passed.
Exact browser check results are in preview-checks.json.

The first rendered check caught an older CSS rule overriding the desktop Command-tab hiding rule. Specificity was corrected before final verification.
Phone comparison captures were taken with the same focus and menu interactions as version 16.
Chrome phone emulation was used. No physical-device verification is claimed.
Doug's laptop review and Muse's independent verification remain their final gates.

## Live version 17 verification

The approved saved version was deployed directly. No application code changed during publication.
The initial live check reached the previous menu during deployment propagation.
Both the custom domain and platform hostname subsequently served the corrected Command page.
The complete live check was then rerun and passed.

All seven desktop roles have exactly one visible link label for each sidebar entry.
The full sidebar href lists match version 14 exactly.
The next-24-hours dashboard or associate Work Queue appears within the first screenful.
All 41 destinations opened through actual desktop sidebar clicks.
The performance page retained its existing management tab strip.
No horizontal page overflow occurred at 1440px or 390px.
All seven live phone screenshots are byte-identical to version 16.
Mobile More retained every existing role destination and passed dismissal checks.
Exact results are in live-checks.json.

| Person | Live desktop | Live phone |
| --- | --- | --- |
| Elena North | [1440px](live-1-1440.png) | [390px](live-1-390.png) |
| Rina Patel | [1440px](live-2-1440.png) | [390px](live-2-390.png) |
| Avery Moss | [1440px](live-3-1440.png) | [390px](live-3-390.png) |
| Maya Chen | [1440px](live-4-1440.png) | [390px](live-4-390.png) |
| Nia Cole | [1440px](live-5-1440.png) | [390px](live-5-390.png) |
| Theo Grant | [1440px](live-6-1440.png) | [390px](live-6-390.png) |
| Sam Lee | [1440px](live-7-1440.png) | [390px](live-7-390.png) |
