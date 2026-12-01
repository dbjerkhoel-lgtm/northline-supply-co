# NORTHLINE project instructions

Follow the parent development standards in addition to these project rules.

## GitHub finishing workflow

- The owner requested that completed work be committed and pushed to the private `dbjerkhoel-lgtm/northline-supply-co` repository as part of finishing work in this chat.
- Review the diff, stage only intended project files, check for secrets/client data, run the relevant checks, commit, push, and verify the remote branch matches the local commit.
- Never commit environment files, `.dev.vars`, tokens, keys, credentials, real client data, browser sessions, databases, or private exports. Do not print credentials during authentication.
- A GitHub push does not authorize a Sites deployment. Keep local-only work off production until the owner explicitly requests deployment.

## Current visual remodel boundary

- Preserve all control names, actions, settings, permissions, defaults, thresholds, configuration, data models, terminology, screens, and workflow outcomes during visual work.
- Fix visual defects only. Record behavioral defects with evidence, expected behavior, and a proposed fix; wait for the owner's ruling before implementing behavioral changes.
- Keep fictional-demo disclosures and synthetic session isolation intact.
- Phone task screens target 390px with readable quantities, status, and next action, at least 44px touch targets, and no horizontal task-page scrolling. Keep desktop command views dense.
- The remodel's rendered phone/desktop review and before/after screenshots are still pending. Do not report those checks as complete until executed.
