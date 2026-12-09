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
| 09/12/2026 | Telefono, barra in basso (schermi fino a 430 px): il riquadro della scheda attiva è largo quanto la parola (circa 27 px per «Craft» e «Altro») e sembra schiacciato. Dargli una larghezza minima uguale per tutte le schede (per esempio 56-64 px), lasciando invariati testi e icone. Dove: #tabbar button.on. Perché: si capisce subito dove ci si trova. Riferimento: indicatore a pillola della barra di navigazione Material 3 (https://developer.android.com/develop/ui/compose/components/navigation-bar). Impegno: basso (1-2 ore). | approvata, fatta in 0.18.0 |
| 09/12/2026 | Telefono, barra in basso: lo sfondo è leggermente trasparente e il testo della pagina si legge dietro le etichette. Renderlo pieno (o sfocato) sotto le cinque voci. Dove: #tabbar sotto 700 px. Perché: etichette piccole (10 px) più leggibili durante lo scorrimento. Riferimento: barra di navigazione Material 3 (https://developer.android.com/develop/ui/compose/components/navigation-bar). Impegno: basso (1 ora). | approvata, fatta in 0.18.0 |
| 09/12/2026 | Craft Planner su computer: tenere fissa in alto la riga delle intestazioni (e la colonna Prodotto sugli schermi stretti) mentre si scorrono le 90 ricette. Dove: tabella .cpl. Perché: a metà elenco non si sa più quale colonna sia Craftabili e quale Priorità. Riferimento: Nielsen Norman Group sulle tabelle (https://www.nngroup.com/articles/mobile-tables/). Impegno: basso (mezza giornata). | approvata, fatta in 0.18.0 (colonna Prodotto fissa sugli schermi stretti non fatta) |

## Proposte di nuove funzioni

| Data | Proposta | Stato |
|---|---|---|
| 06/12/2026 | Crafting di gruppo: un membro pubblica un ordine di craft e il sito suggerisce quali lotti di materiali dei membri danno la migliore qualità prevista, con richiesta di prestito del materiale. Risolve: i lotti migliori sono sparsi tra i membri. Impegno: medio (2-3 giorni). | approvata, fatta in 0.15.0 |
| 06/12/2026 | Promemoria soglie di qualità: avviso quando un nuovo lotto in magazzino porta un prodotto in una fascia di pip superiore (per esempio +1 pip sul JS-300). Impegno: basso (1 giorno). | approvata, fatta in 0.15.0 |
| 07/12/2026 | Copertura blueprint dell'org: ogni membro segna i blueprint che ha sbloccato e il sito mostra chi può craftare cosa e quali ricette nessuno ha ancora. Risolve: sapere a chi chiedere un craft. Riferimento: "Org Stats" di Forge (https://seeknd.github.io/Forge). Impegno: medio (2 giorni). | approvata, fatta in 0.16.0 |
| 07/12/2026 | Invio di un ordine di gruppo a un canale Discord dell'org con un tocco (webhook configurato dall'admin), con stato di avanzamento aggiornabile. Risolve: gli ordini restano visibili anche a chi non apre il sito. Riferimento: work orders di Forge. Impegno: basso-medio (1-2 giorni). | approvata, fatta in 0.16.0 |
| 08/12/2026 | Lotti prenotati per gli ordini di gruppo: chi accetta di fornire materiale lo «prenota» per un ordine; la Qualità prevista e gli altri ordini non lo contano più finché l’ordine è aperto, con scadenza automatica. Risolve: oggi due ordini possono contare sugli stessi lotti migliori. Impegno: medio (2-3 giorni, serve una tabella nuova). | approvata, fatta in 0.17.0 |
| 08/12/2026 | Spedizione di mining dai materiali mancanti: da un ordine di gruppo un tocco crea un evento Mining con la lista di cosa manca, quantità, qualità da raggiungere e luoghi presi dai dati di gioco; a fine evento ognuno carica il bottino e l’ordine si aggiorna. Risolve: passare da «manca materiale» a un’uscita organizzata. Impegno: medio (2 giorni). | approvata, fatta in 0.17.0 |
| 09/12/2026 | «Stima contro gioco»: dopo un craft, dal riquadro della Qualità prevista il membro tocca «Com’è venuto?» e inserisce qualità, pip o statistiche viste nel gioco; il sito le salva accanto alla stima con lotti usati e versione del gioco e segnala le differenze. Risolve: oggi nessuna fonte pubblica chiarisce se le percentuali di due slot si moltiplicano o si sommano e come si comportano i lotti mescolati; l’org lo scoprirebbe con dati propri. Impegno: medio (2 giorni, serve una tabella nuova). | approvata, fatta in 0.18.0 |
| 09/12/2026 | Obiettivi di craft dell’org: ogni membro mette una stella alle ricette che vorrebbe; il sito somma i materiali mancanti per tutti gli obiettivi, ordina i minerali da cercare per quanti obiettivi sbloccano e dice chi ha il blueprint. Risolve: sapere cosa minare quando non c’è un ordine preciso. Impegno: medio (2 giorni, serve una tabella nuova). | approvata, fatta in 0.18.0 |

## Revisione codice

Rotazione delle aree rilette a fondo (una per notte).

| Data | Area | Esito |
|---|---|---|
| 07/12/2026 | Magazzino: sicurezza dei render | fatta |
| 08/12/2026 | Database di gioco | corretti filtri doppi al cambio sezione e filtri ereditati dalla ricerca globale; rimosso codice morto (0.16.1). Prossima: Craft Planner e ordini di gruppo |
| 09/12/2026 | Craft Planner e ordini di gruppo | corretti il conteggio dei craftabili con scorte esatte, il ritorno forzato sugli ordini dopo un cambio scheda e il doppio salvataggio; tolti calcoli ripetuti (0.17.2). Prossima: eventi e presenze |

## Da decidere (dati)

| Data | Nota | Stato |
|---|---|---|
| 09/12/2026 | Qualità selezionabili nel magazzino diverse dai dati di gioco LIVE 4.10.3: Quartz E 552 (gioco 522, in uso), Janalite D 623 (gioco 632, in uso) e A 929 (gioco 926), Gold F 359 (gioco 264), Corundum F 318 (gioco 309), Jaclium F-S 322/549/663/745/871/916/964 (gioco 284/576/607/781/864/941/955). Non modificate: i nomi dei lotti già salvati cambierebbero. | approvata: restano i valori attuali; da rivedere alla pubblicazione della 5.0 live, se necessario (decisione del 09/12/2026) |
