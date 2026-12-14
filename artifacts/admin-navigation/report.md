# Northline admin process navigation

Counter item 0ae8e336-3b76-4da7-a0f4-7747c8fbfd3c

Based on live Sites version 13 and GitHub 9206275.
Saved Sites version 14, source d2ceb95c29fd56a26cb3fcd3637212c42fdfeadc.
Publication is blocked by automatic approval review, which requires explicit owner deployment approval. Version 13 remains live.

## Changes

Removed the phone CSS rule that hid every nonactive sidebar group.
The home page now presents the complete process directory below Preview as.
Subpages retain every relevant sidebar group, including on phones.
Both lists use the same role selection rules.
Command links directly to the existing /admin/command dashboard.
Printable Labels is listed alongside the other existing pages.
No process pages, page access guards, inventory transactions, seed data or permission settings changed.

## Role checks

| Person | Role | Listed pages | Phone | Desktop |
| --- | --- | --- | --- | --- |
| Elena North | Owner | 41, all process groups | [390px](preview-1-390.png) | [1440px](preview-1-1440.png) |
| Rina Patel | Warehouse Manager | 41, all process groups | [390px](preview-2-390.png) | [1440px](preview-2-1440.png) |
| Avery Moss | Inventory Controller | 23, inventory, route work, purchasing and reporting | [390px](preview-3-390.png) | [1440px](preview-3-1440.png) |
| Maya Chen | Receiver | Work Queue, Receiving | [390px](preview-4-390.png) | [1440px](preview-4-1440.png) |
| Nia Cole | Picker/Packer | Work Queue, Fulfillment | [390px](preview-5-390.png) | [1440px](preview-5-1440.png) |
| Theo Grant | Picker/Packer | Work Queue, Fulfillment | [390px](preview-6-390.png) | [1440px](preview-6-1440.png) |
| Sam Lee | Viewer | 20, inventory, route work and read-only reporting | [390px](preview-7-390.png) | [1440px](preview-7-1440.png) |

## Verification

All seven people were selected using Preview as in Chrome at 390 by 940 and 1440 by 940.
Main directory and sidebar links matched for every person.
No duplicate entries or horizontal page overflow occurred.
All 41 listed destinations returned HTTP 200 in the preview at phone width.
The Inventory Monitor subpage retained all 41 sidebar links for the Owner.
Receiver still encounters Management access required at /admin/command and Operational monitor access is restricted at /admin/monitors/inventory.
Receiving subpage correctly retains only the Receiver's two links.

All 69 automated tests, TypeScript, full ESLint in the clean Sites checkout and production build passed.
The outer workspace's full lint scanned old generated baseline folders and failed there. The clean source checkout passed without those unrelated generated files.
The preview was rerun after the final Command destination change.
Phone verification used browser emulation. Doug's physical phone review and Muse's live recheck remain pending deployment approval.

The exact per-person link lists are in preview-checks.json.
