# Proposte notturne

Elenco delle proposte del controllo notturno. Nessuna è implementata senza l'autorizzazione dell'utente.
Stati: in attesa, approvata, scartata.

## Proposte grafiche

| Data | Proposta | Stato |
|---|---|---|
| 06/12/2026 | Qualità prevista: barra di qualità per slot con soglie colorate (Q 500, 700, 900) sotto il valore numerico, così si vede a colpo d'occhio quanto manca alla fascia successiva. Riferimento: indicatori di soglia di regolith.rocks (https://regolith.rocks). | approvata, fatta in 0.15.0 |
| 06/12/2026 | Mobile: barra di navigazione inferiore fissa con le 4 schede più usate (magazzino, craft, eventi, chat) e le altre in un menu "Altro". Riferimento: app mobile di erkul.games (https://www.erkul.games). | approvata, fatta in 0.15.0 |
| 07/12/2026 | Tabelle larghe (magazzino, database) su telefono: layout a schede con i campi chiave invece dello scroll orizzontale. Riferimento: erkul.games v5, ricostruito da zero (https://robertsspaceindustries.com/community-hub/post/erkul-games-v5-is-live-rebuilt-from-scratch-QROqJdaByqXYJ). | approvata, fatta in 0.16.0 |
| 07/12/2026 | Ricerca rapida globale (Ctrl+K / icona lente) per saltare a materiali, ricette, eventi e membri da qualsiasi scheda. Riferimento: ricerca globale di starcitizen.tools (https://starcitizen.tools/Crafting). | approvata, fatta in 0.16.0 |
| 08/12/2026 | Database di gioco su telefono: le due righe di pillole (sezioni e categorie) occupano quasi tutto lo schermo prima della ricerca. Mettere la ricerca in alto, le categorie in una sola riga scorrevole e un pulsante «Filtri», con sotto i filtri attivi come pillole removibili (non solo il loro numero). Perché: si arriva subito ai risultati. Riferimento: Baymard, filtri applicati (https://baymard.com/blog/how-to-design-applied-filters). Impegno: basso-medio (1 giorno). | approvata, fatta in 0.17.0 |
| 08/12/2026 | Eventi su telefono: il modulo «Nuovo evento» è sempre aperto e spinge «In programma» sotto lo schermo. Mostrare prima gli eventi in programma e aprire il modulo da un pulsante «Nuovo evento». Perché: chi apre la scheda vuole soprattutto vedere e confermare gli eventi. Riferimento: dashboard di GuildOrder, dove ogni numero porta alla schermata in cui agire (https://guildorder.com/ledger/a-website-fit-for-your-guild). Impegno: basso (mezza giornata). | approvata, fatta in 0.17.0 |
| 08/12/2026 | Craft Planner su telefono: in ogni scheda prodotto portare in testa, accanto al nome, i pezzi craftabili e la qualità prevista come due etichette, lasciando classe e priorità sotto. Perché: sono i due dati che decidono se craftare e oggi sono in fondo alla scheda. Riferimento: schede riassuntive di GuildOrder (https://guildorder.com/ledger/a-website-fit-for-your-guild). Impegno: basso (mezza giornata). | approvata, fatta in 0.17.0 |

## Proposte di nuove funzioni

| Data | Proposta | Stato |
|---|---|---|
| 06/12/2026 | Crafting di gruppo: un membro pubblica un ordine di craft e il sito suggerisce quali lotti di materiali dei membri danno la migliore qualità prevista, con richiesta di prestito del materiale. Risolve: i lotti migliori sono sparsi tra i membri. Impegno: medio (2-3 giorni). | approvata, fatta in 0.15.0 |
| 06/12/2026 | Promemoria soglie di qualità: avviso quando un nuovo lotto in magazzino porta un prodotto in una fascia di pip superiore (per esempio +1 pip sul JS-300). Impegno: basso (1 giorno). | approvata, fatta in 0.15.0 |
| 07/12/2026 | Copertura blueprint dell'org: ogni membro segna i blueprint che ha sbloccato e il sito mostra chi può craftare cosa e quali ricette nessuno ha ancora. Risolve: sapere a chi chiedere un craft. Riferimento: "Org Stats" di Forge (https://seeknd.github.io/Forge). Impegno: medio (2 giorni). | approvata, fatta in 0.16.0 |
| 07/12/2026 | Invio di un ordine di gruppo a un canale Discord dell'org con un tocco (webhook configurato dall'admin), con stato di avanzamento aggiornabile. Risolve: gli ordini restano visibili anche a chi non apre il sito. Riferimento: work orders di Forge. Impegno: basso-medio (1-2 giorni). | approvata, fatta in 0.16.0 |
| 08/12/2026 | Lotti prenotati per gli ordini di gruppo: chi accetta di fornire materiale lo «prenota» per un ordine; la Qualità prevista e gli altri ordini non lo contano più finché l’ordine è aperto, con scadenza automatica. Risolve: oggi due ordini possono contare sugli stessi lotti migliori. Impegno: medio (2-3 giorni, serve una tabella nuova). | approvata, fatta in 0.17.0 |
| 08/12/2026 | Spedizione di mining dai materiali mancanti: da un ordine di gruppo un tocco crea un evento Mining con la lista di cosa manca, quantità, qualità da raggiungere e luoghi presi dai dati di gioco; a fine evento ognuno carica il bottino e l’ordine si aggiorna. Risolve: passare da «manca materiale» a un’uscita organizzata. Impegno: medio (2 giorni). | approvata, fatta in 0.17.0 |

## Revisione codice

Rotazione delle aree rilette a fondo (una per notte).

| Data | Area | Esito |
|---|---|---|
| 07/12/2026 | Magazzino: sicurezza dei render | fatta |
| 08/12/2026 | Database di gioco | corretti filtri doppi al cambio sezione e filtri ereditati dalla ricerca globale; rimosso codice morto (0.16.1). Prossima: Craft Planner e ordini di gruppo |
