# The Black Hole · sito della squadriglia

«Squadriglia» è il nome che usiamo per il nostro gruppo: amici che fanno parte di un’organizzazione (org) più grande. Nei testi del sito e nei documenti si scrive «squadriglia», non «org».

Sito privato della squadriglia Star Citizen "The Black Hole": magazzino condiviso, database di gioco, blueprint e Craft Planner, set di armatura, ordini di gruppo, eventi con presenze, equipaggio e calendario, chat, assistente IA Event Horizon, log e news RSI.

## Come è organizzato

- `public/`: i file pubblicati da Cloudflare Workers. `index.html` (tutto il sito, JavaScript senza librerie oltre a Supabase), `config.js`, `catalog.json`, `logo.jpg`, `manifest.webmanifest` e `data/` (dati estratti dai file di gioco).
- `supabase/functions/`: le Edge Function di Supabase (`ai`, `backup-hangar`, `restore-hangar`, `event-reminders`, `order-discord`, `sync-news`).
- `supabase/migrations/` e `supabase/schema/`: le modifiche al database e lo schema completo, come riferimento. Si applicano dall'editor SQL di Supabase.
- `scripts/`: strumenti per rigenerare i dati (per esempio `build-craft-mods.py`).
- `tests/`: la simulazione `sim.js`, obbligatoria su ogni pull request (vedi `tests/README.md`).
- `docs/`: proposte e report del controllo notturno.
- `wrangler.toml`: dice a Cloudflare Workers di pubblicare solo la cartella `public/`.

## Come pubblicare una modifica

1. Crea un branch, fai le modifiche e apri una pull request verso `main`.
2. Aggiungi la voce nel Registro versioni di `index.html` e in `CHANGELOG.md` (SemVer: MINOR per nuove funzioni, PATCH per correzioni).
3. Quando il check `sim` è verde e la unisci su `main`, Cloudflare Workers pubblica automaticamente il sito.

Indirizzo del sito: https://the-black-hole.blackhole-sc.workers.dev
