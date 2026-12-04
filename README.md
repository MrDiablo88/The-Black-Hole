# The Black Hole · sito della org

Sito privato della org Star Citizen "The Black Hole": magazzino condiviso, blueprint, Craft Planner, log e news.

## Come è organizzato

- `public/` contiene i file che vengono pubblicati: `index.html`, `config.js`, `catalog.json`, `logo.jpg`.
- `supabase/functions/` contiene le Edge Function di Supabase (per ora `sync-news`, che aggiorna le notizie).
- `wrangler.toml` dice a Cloudflare Workers di pubblicare solo la cartella `public/`.

## Come pubblicare una modifica

1. Crea un branch, fai le modifiche e apri una pull request verso `main`.
2. Quando la unisci su `main`, Cloudflare Workers pubblica automaticamente il sito.

Indirizzo del sito: https://the-black-hole.blackhole-sc.workers.dev

## Database

Il database è su Supabase. Le tabelle, le policy RLS e le pianificazioni sono descritte nel progetto Supabase; non serve nessun comando per applicarle dal repository.
