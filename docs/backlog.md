# Maintenance backlog

Open items from the nightly review. Nothing here ships without the owner's approval.
Completed items live in `CHANGELOG.md`.

## Code review rotation

| Last review | Area | Next |
|---|---|---|
| 2026-12-14 | Admin and settings (Members, profile, maintenance) | CSS |

## Open data questions

| Date | Note | Status |
|---|---|---|
| 2026-12-09 | Selectable ore qualities in the hangar differ slightly from LIVE 4.10.3 data (Quartz, Janalite, Gold, Corundum, Jaclium). Kept as is so saved lot names do not change. | Review when 5.0 goes LIVE |
| 2026-12-12 | Mineral list in the Database shows “4000 / 3000” for Aphorite, Dolivine and Beradom (community values). Game data: Aphorite and Dolivine are hand-mining only (3000), Beradom vehicle-only (4000). Proposal: use game values. | Pending |
| 2026-12-13 | Predicted quality with two slots on the same stat (e.g. cooler cooling): the site multiplies the effects; some community sources say they add up. Needs an in-game test recorded via “Com’è venuto?”. | Pending |

## Open maintenance items

| Date | Note | Status |
|---|---|---|
| 2026-12-14 | The deployed `ai` edge function predates 0.21.1: its prompt still says “org”. Needs a deploy from `supabase/functions/ai`. | Waiting for deploy |
| 2026-12-14 | Database snapshots do not include craft goals, in-game results or “tonight”; restore does not cover loans and loot, although they are in the snapshot. Needs a migration. | Pending |
| 2026-12-14 | `event-reminders` ignores the error when reading already sent notices, so a failed read could send reminders twice. Fix together with its next deploy. | Pending |
