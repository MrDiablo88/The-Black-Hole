# Simulazione del sito

Test automatici che aprono il sito in Chrome con un database finto (nessun dato reale viene toccato).
Verificano: layout senza scorrimento orizzontale, versione BETA 0.8.0, pulsante chat, apertura di ogni scheda,
news dal database, ricerca nel magazzino, invio in chat, assistente IA e schermata di accesso per utenti non loggati.

## Avvio
1. Servire la cartella `public/`, per esempio: `python3 -m http.server 8765 --directory public`
2. Con Node e il pacchetto `playwright` installati: `node tests/sim.js`
   (variabili opzionali: `SITE_URL`, `CHROME_PATH`)

Gli screenshot finiscono in `tests/screenshots/`.

Nota: `fake-supabase.js` simula il client Supabase, quindi il test non verifica la libreria reale nè il login Discord.
Login Discord e permessi reali vanno verificati sull'anteprima.
