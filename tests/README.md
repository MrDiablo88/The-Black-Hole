# Simulazione del sito

Test automatici che aprono il sito in Chrome con un database finto (nessun dato reale viene toccato).
Verificano layout su telefono e desktop senza scorrimento orizzontale, apertura di ogni scheda, magazzino,
Craft Planner e qualità prevista, ordini di gruppo, eventi, chat, assistente IA, news, temi e versione del Registro.

## Avvio
1. Servire la cartella `public/`, per esempio: `python3 -m http.server 8765 --directory public`
2. Con Node e il pacchetto `playwright` installati: `node tests/sim.js`
   (variabili opzionali: `SITE_URL`, `CHROME_PATH`)

Gli screenshot finiscono in `tests/screenshots/` (da non committare).

Nota: la simulazione intercetta le chiamate a Supabase, quindi non verifica la libreria reale né il login Discord.
Login Discord e permessi reali vanno verificati sul sito.
