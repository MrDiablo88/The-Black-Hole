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

## In italiano

App web privata de **The Black Hole**, una squadriglia di Star Citizen. L'interfaccia del sito è in italiano.

**Funzioni:** hangar e inventario condivisi, database di gioco, blueprint e Craft Planner con qualità prevista, set di armature, ordini di crafting di gruppo, prestiti e divisione del bottino, eventi con conferma di presenza, ruoli dell'equipaggio ed esportazione del calendario, chat, l'assistente Event Horizon, registro delle attività e notizie RSI.

**Com'è fatta**

- **Sito:** una sola pagina in JavaScript puro (`public/index.html`), senza passaggi di compilazione.
- **Dati e accessi:** Supabase (Postgres con sicurezza a livello di riga, accesso con Discord, archivio file, tempo reale, Edge Functions, `pg_cron`).
- **Pubblicazione:** Cloudflare Workers, in automatico a ogni modifica di `main`.
- **Dati di gioco:** estratti dai file del gioco tramite scunpacked-data e sc-gamedata-dumps.

**Cartelle**

- `public/`: il sito pubblicato (pagina, configurazione, catalogo, dati di gioco).
- `supabase/`: funzioni, migrazioni e schema completo del database.
- `scripts/`: strumenti che generano i dati (modificatori di crafting, firme dei minerali).
- `tests/`: simulazione completa, eseguita a ogni richiesta di modifica.
- `docs/backlog.md`: elenco dei lavori di manutenzione.

**Provarla in locale**

```bash
python3 -m http.server 8765 --directory public   # serve il sito in locale
npm install --no-save playwright                  # una volta sola
node tests/sim.js                                 # esegue la simulazione
```

La simulazione usa un Supabase finto: non tocca mai i dati veri.

**Rilasci:** si lavora su un ramo e si apre una richiesta di modifica verso `main`; la versione va aggiunta a `CHANGELOG.md` e alle note di rilascio nel sito; il controllo `sim` deve passare prima dell'unione.

**Copie di sicurezza:** copia del database e dei file dell'hangar a orari fissi, conservate per 5 giorni; gli amministratori ripristinano dalla scheda Manutenzione.

---

Star Citizen® is a trademark of Cloud Imperium Games. This is an unofficial fan project.
