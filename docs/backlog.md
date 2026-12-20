# Maintenance backlog

Open items from the nightly review. Nothing here ships without the owner's approval.
Completed items live in `CHANGELOG.md`.

## Code review rotation

| Last review | Area | Next |
|---|---|---|
| 2026-12-18 | Game database | Craft Planner |

## Open data questions

| Date | Note | Status |
|---|---|---|
| 2026-12-09 | Selectable ore qualities in the hangar differ slightly from LIVE 4.10.3 data (Quartz, Janalite, Gold, Corundum, Jaclium). Kept as is so saved lot names do not change. | 5.0 LIVE since 2026-12-18: compare with 5.0.205 data in the next nightly review |
| 2026-12-12 | Mineral list in the Database shows “4000 / 3000” for Aphorite, Dolivine and Beradom (community values). Game data: Aphorite and Dolivine are hand-mining only (3000), Beradom vehicle-only (4000). Proposal: use game values. | Done in 0.26.0 |
| 2026-12-13 | Predicted quality with two slots on the same stat (e.g. cooler cooling): the site multiplies the effects; some community sources say they add up. Needs an in-game test recorded via “Com’è venuto?”. | Pending |
| 2026-12-15 | 7 catalog products (Arbor MH1/MH2, Helix I/II, Abrade, Cinch, Geist ASD Core) have no predicted quality: their blueprint names differ and mining/salvage stats are not handled. Game data has the modifiers. | Done in 0.25.0 |
| 2026-12-15 | Event seats per role: creator sets seats, card shows e.g. “Gunner 1/3”, waitlist when full. Migration `event_seats` applied on 2026-12-15. | Done in 0.25.0 |

## Open maintenance items

| Date | Note | Status |
|---|---|---|
| 2026-12-20 | 0.29.0 moved blueprints, components, mining and new items/vehicles to 5.0.205 LIVE (sc-gamedata-dumps). Item and ship detail pages of older entries still come from scunpacked-data 4.10.3; new 5.0 items have basic stats only. Refresh items and ships when scunpacked-data publishes a 5.0 LIVE build. | Pending |
| 2026-12-15 | Group orders: keep a draft of the new-order form (product, pieces, note) while cards are redrawn or the tab changes; clear it after publishing. Add a sim check. | Done in 0.25.3 |
| 2026-12-15 | Migration history: rename local files in supabase/migrations to the versions recorded in the database, add the 8 migrations that exist only in the database (statements from supabase_migrations.schema_migrations, read-only), and mark the 4 local-only ones as applied. If writing the history table is not allowed, prepare the SQL for the owner. Refresh supabase/schema/schema-database.sql. | Done in 0.25.3 |
| 2026-12-14 | Database snapshots do not include craft goals, in-game results or “tonight”; restore does not cover loans and loot, although they are in the snapshot. Migration `20261216010000_backup_restore_full.sql` applied by the owner. | Done in 0.25.2 |
| 2026-12-14 | `event-reminders` ignores the error when reading already sent notices, so a failed read could send reminders twice. Fix together with its next deploy. | Done in 0.25.1 |
| 2026-12-17 | Approved by the owner: compact Craft Planner rows on phones, event answer counts under the buttons, decimal comma, refinery timers (migration `refinery_jobs`), Home card for craftable starred recipes. | Done in 0.27.0; migration 20261217120000_refinery_jobs.sql run by the owner in the SQL editor on 2026-12-17 (verified; not in the migration history) |
