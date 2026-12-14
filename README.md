# The Black Hole

Private web app for **The Black Hole**, a Star Citizen squad (*squadriglia*). The interface is in Italian.

**Features:** shared hangar and inventory, game database, blueprints and Craft Planner with predicted quality, armor sets, group crafting orders, loans and loot split, events with RSVP, crew roles and calendar export, chat, the Event Horizon AI assistant, activity log and RSI news.

## Tech stack

| Layer | Technology |
|---|---|
| Front end | Single-page app in vanilla JavaScript (`public/index.html`), no build step |
| Backend | [Supabase](https://supabase.com): Postgres with row-level security, Auth (Discord), Storage, Realtime, Edge Functions, `pg_cron` |
| Hosting | Cloudflare Workers static assets, deployed automatically from `main` |
| Game data | Extracted from the game files via [scunpacked-data](https://github.com/StarCitizenWiki/scunpacked-data) and [sc-gamedata-dumps](https://github.com/voidput/sc-gamedata-dumps) |

## Repository layout

```
public/               Site served by Cloudflare (index.html, config.js, catalog.json, data/, _headers for browser caching)
supabase/functions/   Edge Functions: ai, backup-hangar, restore-hangar, event-reminders, order-discord, sync-news
supabase/migrations/  Database migrations, applied in order from the Supabase SQL editor
supabase/schema/      Full database schema, to rebuild the project from scratch
scripts/              Data generation tools (craft modifiers, mining signatures)
tests/                End-to-end simulation run on every pull request
docs/backlog.md       Maintenance backlog
wrangler.toml         Cloudflare Workers config (publishes public/ only)
```

## Development

```bash
python3 -m http.server 8765 --directory public   # serve the site locally
npm install --no-save playwright                  # once
node tests/sim.js                                 # run the simulation
```

The simulation mocks Supabase, so it never touches real data. See [`tests/README.md`](tests/README.md).

## Release process

1. Work on a branch and open a pull request against `main`.
2. Add the release to `CHANGELOG.md` and to the in-site release notes (`CHANGELOG` in `public/index.html`), following SemVer, and update the version in the `catalog.json` preload link in the `<head>` of `public/index.html` (the simulation checks it).
3. The `sim` check must pass before merging. Every merge to `main` is deployed automatically.

## Backups

- Database snapshot every night at 02:30 UTC, kept for 5 days.
- Hangar files copied every night at 02:45 UTC, kept for 5 days (the latest copy of each file is always kept).
- Admins can restore from the Maintenance tab.

---

Star Citizen® is a trademark of Cloud Imperium Games. This is an unofficial fan project.
