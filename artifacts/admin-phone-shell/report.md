# Northline mobile admin shell

Counter item 1376f3cd-17a3-461d-a845-1dff50480218.

Based on live version 14 and GitHub 8cd6161.
Final saved Sites version 16, source c18654aeb486dd2dedff83665a9c295014750a30.
Version 16 includes the existing Warehouse Floor link in More and supersedes the intermediate saved version 15.

Doug explicitly approved saved version 16. It is now deployed successfully to the existing public Northline Site at https://northline-preview.handsinthesmoke.com/admin .
Deployment appgdep_6b1ff2355df88191b61f1b536322f687.
Implementation GitHub commit 2110c4eb0d3863a44ab949214b95c3e0e8904931.

## Result

At 390 by 844, admin opens on the current section's working content.
The sticky navy header keeps Northline's fictional-demo identity, section title and Preview as selector in reach.
A fixed bottom bar exposes four existing primary destinations plus More for broad roles.
Receiver and Picker/Packer roles have their two authorized destinations plus More.
More opens a modal sheet with the exact full version 14 process list, in the same groups and order.
The existing Open Warehouse Floor link remains available in the sheet.
Every process is one tap through the primary bar or two taps through More and its link.

The management home shows its existing command dashboard immediately.
Associate home displays the existing Work Queue component on phones.
Desktop keeps its version 14 home directory and sidebar unchanged.
No role-list logic, permissions, page restrictions, settings, data or inventory engine changed.

## Rendered evidence

Phone captures use 390 by 844. Desktop captures use 1440 by 844.
All seven desktop before-and-after screenshot files matched byte for byte.

| Person | Role | Process entries | Phone before | Phone after | Full menu | Desktop comparison |
| --- | --- | --- | --- | --- | --- | --- |
| Elena North | Owner | 41 | [Before](before-1-390.png) | [After](preview-1-390.png) | [More](preview-menu-1-390.png) | [Before](before-1-1440.png) · [After](preview-1-1440.png) |
| Rina Patel | Warehouse Manager | 41 | [Before](before-2-390.png) | [After](preview-2-390.png) | [More](preview-menu-2-390.png) | [Before](before-2-1440.png) · [After](preview-2-1440.png) |
| Avery Moss | Inventory Controller | 23 | [Before](before-3-390.png) | [After](preview-3-390.png) | [More](preview-menu-3-390.png) | [Before](before-3-1440.png) · [After](preview-3-1440.png) |
| Maya Chen | Receiver | 2 | [Before](before-4-390.png) | [After](preview-4-390.png) | [More](preview-menu-4-390.png) | [Before](before-4-1440.png) · [After](preview-4-1440.png) |
| Nia Cole | Picker/Packer | 2 | [Before](before-5-390.png) | [After](preview-5-390.png) | [More](preview-menu-5-390.png) | [Before](before-5-1440.png) · [After](preview-5-1440.png) |
| Theo Grant | Picker/Packer | 2 | [Before](before-6-390.png) | [After](preview-6-390.png) | [More](preview-menu-6-390.png) | [Before](before-6-1440.png) · [After](preview-6-1440.png) |
| Sam Lee | Viewer | 20 | [Before](before-7-390.png) | [After](preview-7-390.png) | [More](preview-menu-7-390.png) | [Before](before-7-1440.png) · [After](preview-7-1440.png) |

## Checks executed

- All seven role lists compared exactly against version 14's captured href lists.
- Primary bar destinations are a subset of the same authorized list.
- All 41 unique destinations opened using More and the destination link.
- First content heading appears within the first 300px on phone home.
- On every destination the content container starts within the first 210px.
- Preview as remains within the first 180px on phone home.
- No horizontal page overflow occurred at either checked width.
- Bottom navigation remained within the 844px viewport.
- More opens, locks background scrolling, and closes through Escape or its close button.
- Closing restores background scrolling immediately.
- Native dialog provides focus containment. Closing returns focus to More.
- Desktop navigation bar is hidden and the original home directory remains visible.
- All 69 existing tests passed.
- TypeScript, full source ESLint and production build passed. The final Warehouse Floor link addition was linted and rebuilt, then all rendered checks were rerun.

The first shell prototype had delayed scroll restoration on dismissal and weak title contrast. Both were corrected before final verification.
The checks used Chrome mobile emulation. No physical phone test is claimed.
Doug's phone and Muse's independent verification remain their final gates.

Exact role results are in preview-checks.json. The live version 14 baseline results are in before-checks.json.

## Live version 16 verification

The saved version was published directly after approval. No application code changed during deployment.
All seven roles passed on the public custom domain at 390 by 844 and 1440 by 844.
All 41 destinations opened using More and the destination link on mobile.
Role lists matched version 14 exactly. Primary destinations remained subsets of each role's existing access.
Content appeared in the first screenful. Preview as and bottom navigation remained reachable.
No horizontal page overflow occurred. Escape and Close dismissed the menu and restored scrolling.
Exact check results are recorded in live-checks.json.

| Person | Live phone | Live More menu | Live desktop |
| --- | --- | --- | --- |
| Elena North | [390px](live-1-390.png) | [Menu](live-menu-1-390.png) | [1440px](live-1-1440.png) |
| Rina Patel | [390px](live-2-390.png) | [Menu](live-menu-2-390.png) | [1440px](live-2-1440.png) |
| Avery Moss | [390px](live-3-390.png) | [Menu](live-menu-3-390.png) | [1440px](live-3-1440.png) |
| Maya Chen | [390px](live-4-390.png) | [Menu](live-menu-4-390.png) | [1440px](live-4-1440.png) |
| Nia Cole | [390px](live-5-390.png) | [Menu](live-menu-5-390.png) | [1440px](live-5-1440.png) |
| Theo Grant | [390px](live-6-390.png) | [Menu](live-menu-6-390.png) | [1440px](live-6-1440.png) |
| Sam Lee | [390px](live-7-390.png) | [Menu](live-menu-7-390.png) | [1440px](live-7-1440.png) |
