# Changelog

Registro delle versioni di The Black Hole. Numerazione SemVer: MINOR per nuove funzioni rilevanti, PATCH per correzioni e variazioni; 1.0 sarà l’uscita dalla beta.

## 0.22.0 — 13/12/2026

Ruolo di proprietario e admin con più poteri sul magazzino

**Novità**

- Nuovo ruolo «proprietario», uno solo: solo lui nomina e toglie gli admin, revoca o elimina un admin o un membro già approvato, vede i backup e ripristina database e file del magazzino (scheda Manutenzione).
- Nessuno, dal sito, può togliere al proprietario ruolo, approvazione o account.
- Gli admin possono modificare il magazzino di ogni membro: dal profilo del membro, scheda Magazzino, «Modifica il magazzino di…» oppure il cestino accanto a ogni voce.

**Variazioni**

- Gli admin continuano ad approvare i nuovi membri, revocare i membri semplici e moderare chat, foto, news, eventi e ordini; non gestiscono più gli altri admin né i backup.
- Nei profili compare l’etichetta «proprietario».

**Dettagli tecnici**

- Migrazione 20261213010000_ruolo_proprietario.sql (da applicare dall’editor SQL di Supabase): ruolo owner, is_owner(), is_admin() vero anche per il proprietario, trigger members_guard, backup e restore_backup solo al proprietario, policy degli admin su stock.
- Funzione restore-hangar: controlla is_owner (da ripubblicare).
- public/index.html: isAdm(), isOwn(), roleTxt(), stockSet/stockDel con il membro di destinazione, msT() per il magazzino di un altro membro (editStockOf).

## 0.21.1 — 13/12/2026

Il nostro gruppo ora si chiama «squadriglia», non più «org»

**Variazioni**

- In tutto il sito, nell’assistente IA Event Horizon, nel README e nei documenti il gruppo si chiama «squadriglia»: siamo amici che fanno parte di un’organizzazione più grande. «Magazzino ORG» diventa «Magazzino di squadriglia».

**Dettagli tecnici**

- Sostituiti solo i testi visibili; nomi interni del codice e del database invariati. specList() mostra con il nuovo nome la specializzazione già salvata. Va ripubblicata la funzione ai.

## 0.21.0 — 13/12/2026

«Stasera ci sono» e novità dall’ultima visita

**Novità**

- «Stasera ci sono»: in Home segni con un tocco che stasera giochi, da che ora e cosa vuoi fare (mining, hauling, craft o quello che c’è). Vedi chi c’è e, quando due o più coincidono, puoi creare l’evento già compilato. La serata si azzera alle 5 del mattino.
- «Dall’ultima tua visita»: in Home un riquadro con eventi e ordini nuovi, richieste di prestito a te e materiali che ti servono aggiunti da altri; ogni riga porta alla scheda giusta. L’ora dell’ultima visita è ricordata su ogni dispositivo separatamente.

**Variazioni**

- Su computer l’intestazione della Home è più bassa: contatori, «Aggiorna il mio magazzino» e assistente si vedono senza scorrere.
- Su telefono il conto alla rovescia dell’evento sta su una riga sola e ha una × per nasconderlo fino alla visita successiva.
- Nel Database, sezione Oggetti, i tipi sono in italiano e raccolti per categoria.

**Dettagli tecnici**

- public/index.html: tonightCard()/tnMatch(), visitSince()/sinceCard(), TIT/tName(), barra #evcd con pulsanti .evgo e .evx, CSS 0.21.0. Nuova tabella tonight (supabase/migrations/20261213000000_stasera_ci_sono.sql), con RLS; dati temporanei, fuori dal backup. tests/sim.js: controlli sulle cinque novità.

## 0.20.5 — 13/12/2026

News più affidabili

**Correzioni**

- Una notizia senza data non compare più come «1 gennaio 1970»: resta senza data.
- Passando subito dalla Home alle News l’elenco viene letto una volta sola.
- Se al primo caricamento la rete manca, le immagini delle navi (banner e news) vengono richieste di nuovo invece di restare vuote per tutta la sessione.

**Dettagli tecnici**

- public/index.html: newsGet() condivide la richiesta in corso (newsLoad); nella lettura da Supabase solo indirizzi https; newsCard() con published_at nullo; bnPool() non conserva un elenco vuoto. tests/sim.js: controllo 5a sulle tre correzioni.
- Controllo notturno: 83 prodotti della Qualità prevista e 83 ricette coincidono con scunpacked-data 4.10.3-LIVE.13165946; dati di gioco invariati.

## 0.20.4 — 12/12/2026

«Dove si trova» più leggibile su computer

**Correzioni**

- Su computer la finestra «Dove si trova» è più larga e le righe delle tabelle (roccia, tipo, signature, probabilità) non vanno più a capo. Su telefono resta com’era.

**Dettagli tecnici**

- public/index.html: .dmc.dmw (fino a 1120 px) in oreInfo(); tabella .kv.orl con white-space:nowrap da 900 px. tests/sim.js: controllo sulle righe senza ritorno a capo.

## 0.20.3 — 12/12/2026

Signature nella finestra «Dove si trova»

**Novità**

- La finestra «Dove si trova» di ogni minerale mostra la signature allo scanner di ogni roccia in cui si trova, con i multipli (×2, ×3…) solo fino al numero di rocce che il gioco mette davvero in un gruppo: per esempio la roccia di Taranite arriva a ×4, quella di Stileron solo a ×2.
- Nelle tabelle dei luoghi una colonna «Signature» con il valore di una roccia e il massimo del gruppo.
- Se il minerale sta dentro la roccia di un altro minerale, la finestra lo spiega: lo scanner mostra la signature di quella roccia. Per i depositi a mano (3.000) e per veicolo (4.000) ricorda che il valore è uguale per tutti i minerali.

**Dettagli tecnici**

- Nuovo script scripts/add-mining-signatures.py: aggiunge a public/data/mining.json, per ognuno dei 599 luoghi, sig (signature della roccia) e cl (probabilità del gruppo, rocce minime e massime) da voidput/sc-gamedata-dumps game-mining-spawns.json 5.0.204.47090; valori identici in 4.10.201.48085 LIVE. Le rocce che esistono solo nella 5.0 di prova (Nyx I) non hanno il gruppo nei dati e mostrano solo ×1.
- public/index.html: sigRows(), sigN(), oreInfo() con riquadro .sgx e colonna Signature.
- tests/sim.js: controlli su multipli di Taranite e Stileron, colonna e depositi a mano.

## 0.20.2 — 12/12/2026

Home nella barra in basso, assistente IA più leggibile

**Telefono**

- La barra in basso ha «Home» come prima voce, accanto a «Magazzino»; il menu «Altro» non la ripete.
- In Home il riquadro dell’assistente IA si legge per intero: testo del campo più corto, pulsante «Chiedi» sotto e spazio prima del briefing.

**Correzioni**

- Assistente IA: una domanda scritta mentre sta ancora rispondendo resta nel campo invece di andare persa.
- Assistente IA: chiudendo la finestra non si riapre più da sola quando finisce la quota.
- Briefing: se si torna in Home mentre si sta preparando, non parte una seconda richiesta.

**Dettagli tecnici**

- public/index.html: TB_MAIN con home; #tabbar sotto 359 px (testo 9 px, ogni voce larga quanto serve al suo nome); .aiqw sotto 520 px; openAs() (invio con AI.busy), aiTurn() (messaggio di chiusura dopo 8 passaggi), briefGen() con richiesta unica; conversazioni azzerate al cambio di account in start().
- tests/sim.js: controlli su barra in basso (anche a 320 px), riquadro IA, domanda non persa e briefing unico.

## 0.20.1 — 11/12/2026

Prestiti e divisione del bottino attivi

**Magazzino**

- Il database è aggiornato: la pagina «Prestiti», «L’ho consegnato» negli ordini e «Dividi il bottino» negli eventi Mining sono ora utilizzabili.

**Dettagli tecnici**

- Migrazione 20261211000000_prestiti_e_bottino.sql applicata dall’editor SQL di Supabase.

## 0.20.0 — 11/12/2026

Cestino, prestiti, divisione del bottino

**Magazzino**

- Cestino per eliminare un materiale: in «Il mio magazzino», nel Magazzino di squadriglia (solo sulle proprie voci) e nel proprio profilo. Subito dopo si può premere «Annulla».
- Dopo «Aggiungi» c’è «Annulla», che toglie solo l’aggiunta appena fatta.
- In cima a «Il mio magazzino» un pulsante porta alla lista di quello che si possiede.

**Prestiti**

- Nuova pagina «Prestiti» (nel gruppo Magazzino): si segna cosa si è dato e a chi. «Usato» lo toglie dal magazzino di chi l’ha prestato, «Restituito» chiude il prestito.
- Negli ordini di gruppo il pulsante «L’ho consegnato» registra il prestito; il materiale impegnato non viene contato per gli altri ordini.

**Bottino**

- Dall’evento Mining, «Dividi il bottino»: si scelgono presenti, minerali, qualità e SCU, il sito propone parti uguali modificabili e le aggiunge ai magazzini. Può farlo chi organizza o partecipa.
- In fondo alla scheda Eventi lo storico dei bottini, con la possibilità di annullare una divisione sbagliata.

**Telefono**

- Home più compatta: i due pulsanti del magazzino si vedono senza scorrere.
- Set armatura: una riga per materiale con barra e quantità mancante.

**Dettagli tecnici**

- Migrazione 20261211000000_prestiti_e_bottino.sql: tabelle loans, hauls, haul_shares; funzioni loan_close, haul_add, haul_undo; il backup giornaliero include le nuove tabelle (il ripristino da Manutenzione non le gestisce ancora).
- public/index.html: stockSet/stockDel/delBtn, toast con pulsante, presT, haulOpen/haulHistory, stockFree considera i prestiti aperti.
- tests/sim.js: nuovi controlli su cestino, prestiti, bottino e vista telefono.

## 0.19.2 — 11/12/2026

Dove si trovano Aluminum, Stileron e Ghiaccio

**Correzioni**

- Per Aluminum, Stileron e Pressurized Ice il sito ora indica dove estrarli: prima diceva che non risultavano punti di estrazione (22 ricette su 83 ne usano almeno uno).
- Chat: il proprio messaggio non compare più due volte, quello che si scrive durante un invio non si cancella e il conto dei messaggi da leggere non si azzera per errore.
- Navi 600i e 890 Jump: la corazza di serie ha il nome giusto (prima «350r Ship Armor»).

**Dettagli tecnici**

- public/data/mining.json: chiavi aluminium → aluminum e sileron → stileron, come le risorse di gioco (Ore_Aluminum, Ore_Stileron). public/index.html: oreKey() rimanda Pressurized Ice a ice (si ottiene raffinando Raw Ice) e oreInfo() usa la stessa ricerca.
- Chat: chatLoad() ignora le risposte superate (CH.seq) e rilegge i membri solo per autori mai visti (CH.miss); nuove chatSet() e chatAdd(); chatSend() svuota il campo solo se non è cambiato; chatBadge() non salva 0; chiudendo la chat il focus torna al pulsante.
- go() chiude il riquadro della qualità prevista: pushState non genera hashchange e il riquadro poteva restare sopra la scheda nuova.
- Nomi delle corazze ARMR_ORIG_600i e ARMR_ORIG_890J in items-index.json e in cinque file ships/, dalla correzione di scunpacked-data del 10/12 (4.10.3 LIVE).
- Fonti: voidput/sc-gamedata-dumps 5.0.204.35660 (PTU). Ricette e modificatori degli 83 prodotti invariati. tests/sim.js: nove controlli in più su chat e mining.

## 0.19.1 — 10/12/2026

Equipaggio degli eventi attivo

**Eventi**

- Chi risponde «Parteciperò» può ora scegliere nave e ruolo: la scheda mostra i ruoli coperti e quelli che mancano.

**Dettagli tecnici**

- Migrazione 20261210000000_equipaggio_eventi.sql applicata al database.

## 0.19.0 — 10/12/2026

Eventi con equipaggio e calendario, set di armatura

**Eventi**

- Ogni evento mostra la data in un riquadro (giorno, mese e «tra quanti giorni»).
- Risposte in tre contatori con le foto dei membri: un tocco mostra i nomi.
- Nave e ruolo di chi partecipa, con i ruoli coperti e mancanti: compaiono quando il database è aggiornato.
- Pulsanti «Aggiungi al calendario» (file .ics) e «Google Calendar».

**Craft**

- Nuova pagina «Set armatura»: materiali per un set completo, cosa c’è nel magazzino di squadriglia, cosa manca e chi ha i blueprint.

**Altro**

- Quando Eventi, Ordini di gruppo e Obiettivi sono vuoti, un riquadro propone il primo passo.
- Nelle risposte agli eventi ora compaiono sempre i nomi dei membri (prima alcuni risultavano «Membro»).

**Dettagli tecnici**

- Migrazione 20261210000000_equipaggio_eventi.sql: colonne facoltative ship e role in event_rsvp (da applicare dall’editor SQL di Supabase).
- public/index.html: evDate, rsvpBox, crewPick, crewLine, icsText, emptyBox, armBuild e setT; scheda «set» nel gruppo Craft.

## 0.18.7 — 10/12/2026

Eventi più solidi

**Correzioni**

- Nella scheda Eventi, un aggiornamento (una risposta o un nuovo evento di un altro membro) non cancella più quello che si sta scrivendo nel modulo «Nuovo evento».
- Se si cambia scheda mentre gli eventi si stanno caricando, la pagina scelta resta quella.
- Conto alla rovescia utilizzabile anche da tastiera e non più riletto ogni secondo dai lettori di schermo.

**Dettagli tecnici**

- public/index.html: nuova evForm() e modulo conservato in EV.form; evT() ignora le risposte superate (EV.seq) o arrivate fuori scheda, carica risposte, nomi e preferenze in parallelo e segnala l’errore di lettura.
- Avviso eventi: evSince() usa l’ora del server per il controllo di riserva, evPoll() avanza sempre il punto di partenza, evNext() non nasconde il conto alla rovescia per un errore di rete, un solo listener resize (evHH), #evcd con role=button e tabindex.
- tests/sim.js: tre controlli nuovi sulla scheda Eventi.

## 0.18.6 — 09/12/2026

Samsung Internet: niente più colori scuriti

**Correzioni**

- Su Samsung Internet con la modalità scura attiva, pulsanti e bolle arancio non vengono più scuriti in marrone: il sito chiede al browser di non ricalcolare i suoi colori, sia nel tema scuro sia in quello chiaro.

**Dettagli tecnici**

- public/index.html: color-scheme con la parola chiave only (only dark / only light) nel CSS e nella meta color-scheme, che ora segue il tema scelto.
- tests/sim.js: controllo della meta color-scheme in entrambi i temi.

## 0.18.5 — 09/12/2026

Colori giusti anche con la modalità scura di Samsung Internet

**Correzioni**

- Su telefoni Samsung con la modalità scura del browser attiva, pulsanti e numeri arancio diventavano rosso scuro: il browser ricalcolava i colori del sito come se non avesse un tema scuro. Ora il sito dichiara il suo tema scuro e i colori restano quelli normali.

**Dettagli tecnici**

- public/index.html: aggiunta una regola @media (prefers-color-scheme:dark) con i colori principali del tema scuro; con «Prefer Media Query Over Force Dark» Samsung Internet usa questi invece della scurezza forzata.
- tests/sim.js: controllo che la regola esista.

## 0.18.4 — 09/12/2026

Tornano i colori di ieri

**Correzioni**

- Scritte e pulsanti tornano ai colori che il sito aveva fino all’8 dicembre: rosso per errori, eliminazioni, «Esci», badge dei messaggi, esauriti, materiali mancanti e qualità sotto Q 500; l’arancio resta il colore principale del sito.

**Dettagli tecnici**

- public/index.html: --bad torna #ff6b7a (tema scuro) e #c42b3d (tema chiaro), .bad torna a var(--bad); annullata la parte di colore di 0.18.1 e 0.18.2.
- tests/sim.js: tolti i due controlli che imponevano l’arancio, aggiunto un controllo sui colori di ieri.

## 0.18.3 — 09/12/2026

Revisione e pulizia del codice

**Manutenzione**

- Revisione completa del codice: tolte variabili e una regola di stile mai usate. Aspetto e funzioni del sito restano identici.
- Aggiornate le istruzioni del repository e della simulazione; eliminati da GitHub i branch già chiusi.

**Dettagli tecnici**

- public/index.html: rimossi iWho (assistente), BD (destrutturazione di asData), d (tabella statistiche), cnt (eventi) e la regola CSS .qpop .stx.
- README.md e tests/README.md aggiornati; nuovo .gitignore per tests/screenshots/ e tests/measure-tmp.js.

## 0.18.2 — 09/12/2026

Arancio al posto del rosso spento

**Correzioni**

- Dove restava il rosso spento ora c’è lo stesso arancio del resto del sito: qualità sotto Q 500, scarti negativi nei modificatori, errori, pulsanti di eliminazione, «Esci», badge dei messaggi e avvisi di esaurito.

**Dettagli tecnici**

- public/index.html: --bad uguale a --ac (#ff8a2b nel tema scuro, #d9600a nel tema chiaro).
- tests/sim.js: controllo che --bad e --ac coincidano.

## 0.18.1 — 09/12/2026

«The Black Hole» sempre intero in alto e scritte arancio

**Correzioni**

- In alto a sinistra su telefono torna «The Black Hole» completo, su una sola riga: il testo si adatta alla larghezza dello schermo e sui telefoni stretti icone e spazi sono un po’ più piccoli.
- Le scritte «non disponibile» (per esempio i materiali che mancano nel Craft Planner) tornano arancio invece del rosso spento.

**Dettagli tecnici**

- public/index.html: .brand con font-size clamp() per i breakpoint 430, 400 e 340 px, .brand .tt non più nascosto; .bad usa var(--ac). Il rosso resta per errori ed eliminazioni.
- tests/sim.js: controllo su una riga, nessun taglio e colore arancio.

## 0.18.0 — 09/12/2026

Stima contro gioco, obiettivi di craft e rifiniture di Craft Planner e telefono

**Novità**

- Qualità prevista → «Com’è venuto in gioco?»: dopo un craft scrivi qualità, pip e altri valori visti nel gioco; il sito li salva con la stima, i lotti e la versione e mostra lo scarto medio della squadriglia per quel prodotto.
- Craft Planner: una stella ★ accanto a ogni prodotto lo mette tra gli obiettivi della squadriglia. In Ordini di gruppo compare «Obiettivi di craft della squadriglia» con chi può craftarli e i minerali da cercare, in ordine di quanti obiettivi sbloccano.
- Craft Planner su computer: le intestazioni della tabella restano visibili mentre si scorre.

**Su telefono**

- Barra in basso: la scheda attiva ha sempre un riquadro largo almeno 56 px e lo sfondo è pieno, senza il testo della pagina dietro le etichette.

**Dettagli tecnici**

- Migrazione 20261209000000_stima_obiettivi.sql: tabelle craft_observations e craft_goals con RLS (leggono i membri approvati, scrive chi ha inserito, elimina anche un admin). Finché la migrazione non è applicata le due funzioni restano nascoste.
- public/index.html: obLoad()/obOpen()/obSum(), glLoad()/glStar()/glCard(), orgTot(); CSS .gst, .gl, .obl, .qob; table.cpl th sticky da 1100 px (.card.sc.cplw senza overflow); #tabbar sfondo var(--bg) e min-width 56 px sotto 430 px.
- Le tabelle nuove non sono nel backup giornaliero (dati di servizio).
- tests/sim.js: controlli su barra, intestazioni fisse, stella e obiettivi, confronto con il gioco.

## 0.17.2 — 09/12/2026

Conteggio dei pezzi craftabili e ordini di gruppo più solidi

**Correzioni**

- Craft Planner: con scorte esattamente sufficienti per più pezzi (per esempio 0,42 SCU con 0,14 a pezzo) la colonna «Craftabili» poteva indicarne uno in meno. Stessa correzione per l’assistente.
- Ordini di gruppo: se pubblichi, chiudi o elimini un ordine e cambi subito scheda, la pagina non torna più da sola sugli ordini.
- Ordini di gruppo: «Segna come fatto» e «Riapri» non partono due volte con un doppio tocco; se «Chiedi in chat» non riesce, il pulsante torna utilizzabile.

**Dettagli tecnici**

- public/index.html: nuove recNeed()/craftN() usate da craftT() e dai due assistenti; qCell() riceve il magazzino libero calcolato una volta per tabella; ordCard() calcola il piano una sola volta; nuova ordRe().
- Verifica 09/12/2026: ricette, modificatori e valori base degli 83 prodotti coincidono con scunpacked-data 4.10.3-LIVE.13165946 (16 scudi con la nota LIVE già presente). Dati di gioco invariati: la 5.0 è ancora in prova.
- tests/sim.js: controlli su pezzi craftabili esatti, cambio scheda durante il salvataggio di un ordine e doppio tocco.

## 0.17.1 — 08/12/2026

Pagina iniziale più leggera e riservata

**Correzioni**

- Il file della pagina non contiene più una vecchia copia della home con nome, foto profilo e numeri della squadriglia, leggibile anche senza accedere.
- All’apertura compare «Caricamento…» al posto dei dati vecchi.

**Dettagli tecnici**

- public/index.html: header, nav#tabbar e main#app tornano contenitori vuoti, riempiti da nav() e show(); button#as parte nascosto.
- tests/sim.js: controllo che il file servito non contenga nomi, foto o numeri della squadriglia.

## 0.17.0 — 08/12/2026

Lotti prenotati, spedizioni di mining e telefono più comodo

**Novità**

- Ordini di gruppo: «Prenota i miei lotti per questo ordine». Per 7 giorni quel materiale non è contato dalla Qualità prevista e dagli altri ordini; puoi annullare quando vuoi.
- Ordini di gruppo: se manca materiale, «Organizza spedizione di mining» prepara l’evento con quantità, qualità da raggiungere e luoghi.
- Eventi di mining già iniziati: pulsante «Carica il bottino».

**Su telefono**

- Database di gioco: ricerca in alto, categorie su una riga, pulsante «Filtri» e filtri attivi da togliere con un tocco.
- Eventi: si vedono subito quelli in programma, il modulo si apre da «Nuovo evento».
- Craft Planner: pezzi craftabili e qualità prevista in testa a ogni scheda.

**Correzioni**

- Promemoria degli eventi: il controllo automatico non scade più dopo pochi secondi.

**Dettagli tecnici**

- Nuova tabella craft_reservations con RLS (migrazione 20261208010000): ognuno prenota solo i propri lotti; li libera chi li ha prenotati, l’autore dell’ordine o un admin. Dati temporanei, fuori dal backup giornaliero. L’assistente IA continua a contare il magazzino fisico.
- Cron event-reminders-15m: timeout pg_net di 30 s (migrazione 20261208000000).
- public/index.html: stockFree()/resLoad() usati da Craft Planner, Qualità prevista e ordini; l’avviso dei pip continua a contare tutto il magazzino; dbMobile(), tripPlan()/tripOpen().
- tests/sim.js: controlli per le cinque novità su telefono e computer.

## 0.16.1 — 08/12/2026

Database di gioco più robusto e Qualità prevista più precisa

**Correzioni**

- Database di gioco: cambiando sezione mentre un elenco sta ancora caricando non compaiono più filtri doppi o risultati della sezione sbagliata.
- Ricerca globale → Database: azzera anche i filtri «Navi o veicoli di terra» e «Solo disponibili subito», che potevano nascondere i risultati.
- Qualità prevista: consumo di carburante quantum dei 9 motori con il valore preciso del gioco (per esempio Colossus 5,49 invece di 5,50).
- Qualità prevista degli scudi: sotto la tabella è indicato anche il valore del gioco LIVE 4.10.3, diverso da quello della versione di prova 5.0 usata dal database.

**Dettagli tecnici**

- public/index.html: dbT() crea contenitori nuovi a ogni cambio sezione; openDb() azzera anche S.sh.k e S.bp.d; rimosso ctl(), mai chiamato; nuova qLive() e selettore .qlv nel riquadro della qualità prevista.
- scripts/build-craft-mods.py: tabelle FUEL (consumo quantum a precisione piena) e SHIELD_LIVE (16 scudi), ordine delle chiavi stabile a ogni rigenerazione; craft-mods.json rigenerato.
- Fonti: StarCitizenWiki/scunpacked-data 4.10.3-LIVE.13165946, voidput/sc-gamedata-dumps 4.10.201.48085 (LIVE) e 5.0.204.2578 (PTU). Ricette e modificatori degli 83 prodotti invariati.
- tests/sim.js: 112 controlli (cambio sezione durante il caricamento, filtri della ricerca globale, consumo quantum, nota sugli scudi).

## 0.16.0 — 07/12/2026

Ricerca globale, copertura blueprint e ordini su Discord

**Novità**

- Ricerca globale: icona a lente in alto (o Ctrl+K, Cmd+K su Mac) per saltare a sezioni, materiali, ricette del Craft Planner, blueprint e membri, con frecce e Invio; in più la ricerca dello stesso testo in ogni sezione del Database di gioco.
- Blueprint → Copertura della squadriglia: quanti blueprint ha la squadriglia in totale e per tipologia, quanti ne ha ogni membro e quali prodotti del Craft Planner nessuno può craftare (un tocco li cerca nell’elenco).
- Ordini di gruppo: ogni ordine mostra chi può craftarlo (chi ha segnato il blueprint) e, con la spunta «Annuncia su Discord», viene annunciato nel canale della squadriglia alla pubblicazione e al completamento (serve che l’admin attivi il webhook).
- Telefono: anche le tabelle dell’assistente (materiali e tabelle nelle risposte) diventano schede impilate, senza scorrimento orizzontale.

**Dettagli tecnici**

- Nuova edge function order-discord (verify_jwt attivo, codice in supabase/functions/order-discord): legge l’ordine con il token dell’utente (RLS), costruisce il testo lato server e lo manda al webhook del segreto DISCORD_ORDERS_WEBHOOK; «new» solo dall’autore entro 10 minuti, «done» solo se l’ordine è chiuso; allowed_mentions vuoto. Senza segreto risponde {sent:false} e il sito non mostra errori.
- public/index.html: gsIndex/gsOpen/gsBtn (ricerca globale), bpCover (copertura), bpCid/bpOwnersOfName, ordDiscord; stk() applicato alle tabelle del markdown e dei materiali dell’assistente; nuovi selettori .gso, .gsr, .gsb, .bpc, .cvb.
- tests/sim.js: 100 controlli (annuncio Discord, chi può craftare, copertura blueprint senza overflow, ricerca globale con apertura del Craft Planner filtrato).

## 0.15.0 — 06/12/2026

Ordini di gruppo, avviso dei pip, soglie di qualità e barra in basso su telefono

**Novità**

- Ordini di gruppo (Craft → Ordini di gruppo): pubblichi cosa vuoi craftare e il sito sceglie tra i magazzini di tutti i membri i lotti di qualità più alta, mostra la qualità prevista e prepara le richieste di prestito da mandare in chat con un tocco.
- Avviso salto di pip: quando un nuovo lotto nel magazzino di squadriglia porta un power plant in una fascia di pip superiore compare un avviso (e un riquadro in Home), anche subito dopo aver aggiunto il lotto nel tuo magazzino.
- Qualità prevista: sotto ogni qualità, per pezzo e per slot, una barra con le soglie Q 500, 700 e 900 e quanto manca alla fascia successiva.
- Telefono: barra in basso con Magazzino, Craft, Eventi, Chat e il menu Altro per Home, Membri, Database e Utility; la chat si apre sopra la barra. Il logo riporta alla Home.
- Jaclium: aggiunte le qualità da scegliere nel magazzino (Tier F, E, D, C, B, A, S e Perfect), come per gli altri minerali.

**Correzioni**

- Catalogo: tolta una voce «COMPONENTI NAVE» finita per errore tra le qualità del Sadaryx (nessun magazzino la usava).

**Dettagli tecnici**

- Nuova tabella craft_orders con RLS (lettura ai membri approvati, scrittura all’autore, chiusura ed eliminazione anche agli admin); inclusa nel backup giornaliero e nel ripristino (sezione ordini, saltata per le copie precedenti).
- tests/sim.js: controlli per barra in basso e menu Altro, barre delle soglie, ordini di gruppo con richiesta in chat e avviso dei pip.

## 0.14.1 — 05/12/2026

Revisione dei dati della qualità prevista

**Verifica**

- Controllati sui file dei blueprint di scunpacked-data tutti gli 83 prodotti del Craft Planner: segmenti dei modificatori, fasce dei Power Pips e quantità delle ricette coincidono con i dati del sito.
- JS-300: +0 pip è corretto con il magazzino attuale (Beryl migliore Q 677, Savrilium Q 636). Servono Beryl da Q 700 per +1 pip e da Q 900 per +2; Savrilium da Q 900 per un altro +1. Valori base confermati da starcitizen.tools (17 pip, 350 HP).

**Correzioni**

- Prodotti con più blueprint dello stesso nome (BroadSpec S2 e S3): ora si usa quello con materiali e quantità della ricetta; la ricetta del BroadSpec nel catalogo era già giusta.
- Le fasce di qualità usano la media esatta dei lotti, senza arrotondare: una media di 699,6 non vale più come Q 700.

**Dettagli tecnici**

- `qSlots` e `scripts/build-craft-mods.py` scelgono il blueprint per materiali e quantità; `qPlan` conserva la qualità esatta (`qx`) usata da `qStats`.
- `tests/sim.js`: nuovo controllo sulle fasce dei pip del JS-300 (73 controlli).

## 0.14.0 — 05/12/2026

Quanto migliora il pezzo craftato

**Novità**

- Qualità prevista: nuova colonna “Rispetto al pezzo base” con la variazione di ogni statistica per ogni fascia di qualità (per esempio +2 pip, Integrità +18%, Scudo +9%). Su telefono compare sotto i materiali.
- Sotto la tabella, il pezzo migliore confrontato con il pezzo di serie: valore base, valore craftato e differenza (pip, HP, velocità e consumo quantum, scudo, raffreddamento).
- Power plant: pip di energia in più o in meno secondo le fasce di qualità del Voltage Regulator e degli Stator Cores.

**Correzioni**

- Le statistiche sopra Q 500 restavano ferme al 100%: i dati dei blueprint del sito tenevano solo il tratto da Q 0 a Q 500. Ora il modificatore prosegue fino a Q 1000 (per esempio Integrità da ×0,8 a ×1,2).
- Stessa correzione nelle ricette dei blueprint (“Influenza”) e nei dati passati all’assistente IA.

**Dettagli tecnici**

- Nuovo file `public/data/craft-mods.json` (83 prodotti): segmenti completi dei modificatori, fasce dei Power Pips e valori base da `components.json`. Si rigenera con `scripts/build-craft-mods.py`.
- Fonte dei segmenti: file dei blueprint di StarCitizenWiki/scunpacked-data, verificati su quantum drive, power plant, scudi, cooler, radar, armi e armature.
- Più slot sulla stessa statistica: moltiplicatori moltiplicati tra loro, pip sommati. `tests/sim.js`: 70 controlli.

## 0.13.0 — 05/12/2026

Qualità prevista nel Craft Planner

**Novità**

- Craft Planner: nuova colonna “Qualità prevista” con tasto ⓘ e fascia di qualità ottenibile con i materiali del magazzino di squadriglia.
- Passando il mouse (o toccando su telefono) si apre una tabella: qualità prevista, quanti pezzi a quella qualità e qualità del materiale in ogni slot.
- Sotto la tabella, le statistiche del pezzo migliore rispetto al valore base, calcolate dai modificatori del blueprint (da qualità 0 a 1000).

**Dettagli tecnici**

- Stima che usa prima i lotti migliori; più lotti nello stesso slot danno la media pesata sulle quantità. I lotti sotto la qualità minima dello slot sono esclusi.
- I dati dei blueprint si caricano in background all’apertura del Craft Planner; ricette abbinate ai blueprint anche con nomi scritti in modo diverso (apostrofi, spazi).

## 0.12.4 — 05/12/2026

Schema del database e backup dello storico utilizzi

**Manutenzione**

- Aggiunto `supabase/schema/schema-database.sql`: schema completo del database (tabelle, vincoli, funzioni, RLS, bucket, job pg_cron) per ricostruirlo da zero su un progetto nuovo. Verificato su PostgreSQL 16.
- Migrazione `20261205020000_backup_logs.sql`: `make_backup()` include anche la tabella `logs` (storico utilizzi del magazzino), finora esclusa dallo snapshot giornaliero.

## 0.12.3 — 05/12/2026

Codice della funzione IA nel repository

**Manutenzione**

- Aggiunto `supabase/functions/ai/index.ts`: copia del codice della edge function `ai` (Event Horizon) già attiva su Supabase, versione 4. Nessuna modifica al comportamento.

## 0.12.2 — 05/12/2026

Riorganizzazione della numerazione e patch note tecniche

**Documentazione**

- Registro riscritto sull’intera cronologia del repository: 61 commit e 45 pull request dal 3 al 5 dicembre 2026.
- Schema di versione SemVer: MINOR per nuove funzioni rilevanti, PATCH per correzioni, rifiniture e variazioni; 1.0 sarà l’uscita dalla beta.

**Nota**

- Le versioni da 0.1.0 a 0.12.1 sono assegnate a posteriori dalla cronologia git: durante lo sviluppo non erano numerate.

## 0.12.1 — 05/12/2026

Cronistoria storica

**Documentazione**

- Ricostruite le versioni iniziali dai commit del 3 e 4 dicembre.

## 0.12.0 — 05/12/2026

Registro versioni

**Novità**

- Footer della beta: versione, data e accesso al registro, apribile con mouse, tastiera e lettori di schermo (role="button").
- Registro con tutte le versioni, data e modifiche raggruppate per tipo.

**Infrastruttura**

- tests/sim.js verifica il formato della versione (MAJOR.MINOR.PATCH · gg/mm/aaaa) invece di un valore fisso.

## 0.11.3 — 05/12/2026

Assistente IA: conto alla rovescia

**Novità**

- Contatore delle 40 richieste giornaliere con ore e minuti al rinnovo, aggiornato ogni 30 secondi.
- Il messaggio di quota esaurita riporta lo stesso tempo residuo.

**Note tecniche**

- Il rinnovo avviene a mezzanotte UTC (01:00 in Italia d’inverno). Il giorno di quota è calcolato in UTC.

## 0.11.2 — 05/12/2026

Pulizia del layout su telefono

**Mobile**

- Scheda Manutenzione con sola icona nella barra inferiore; etichette intere sugli schermi piccoli.
- Moduli evento e filtri a larghezza piena sotto 520 px; logo della home ridotto a 150 px.
- Pulsante Ripristina sempre visibile: nome file ridotto al solo file (percorso nel title) e colonna flessibile.

## 0.11.1 — 05/12/2026

Manutenzione e misure uniformi

**Novità**

- Scheda Manutenzione dedicata, accanto a Utility, visibile solo agli admin, con pannello backup e ripristino e avviso d’uso per emergenze.

**Miglioramenti**

- Tessere delle liste con misura uniforme: 108×64 px su desktop, 84×52 px su telefono.
- Miniature dei materiali portate alla stessa larghezza dei componenti (prima 64 px contro 108 px).

## 0.11.0 — 05/12/2026

Backup automatici e ripristino

**Novità**

- Backup notturno dei file del magazzino (bucket hangar): copia nel bucket privato backups di ogni file nuovo o modificato, chiave nome + etag.
- Retention di 7 giorni: la copia notturna elimina le copie più vecchie e conserva sempre l’ultima copia di ogni file ancora presente.
- Funzione restore-hangar (solo admin): ripristina un file da una copia, salvando prima la versione attuale.
- Funzione restore_backup (solo admin): ripristino del database per sezioni (magazzino, blueprint, piani, foto, chat, eventi), con copia pre-ripristino; account e membri esclusi.
- Doppia conferma: scelta delle sezioni, poi digitazione di RIPRISTINA.

**Infrastruttura**

- Tabella hangar_backup_log con RLS riservata agli admin e grant a service_role.

## 0.10.0 — 05/12/2026

Rifinitura grafica

**Mobile**

- Intestazione con logo e titolo ridimensionati; piè di pagina non più coperto dalla barra inferiore.
- Quantità del magazzino sulla stessa riga del nome: classe .stkrow, layout a tre colonne sotto 520 px.

**Miglioramenti**

- Titoli di sezione con accento luminoso.
- Home: hero e banner più compatti.
- Indicatore di caricamento unico con role="status"; animazione più lenta con prefers-reduced-motion.
- Tabelle: intestazioni con sfondo, etichette in maiuscoletto, padding uniforme, evidenziazione al passaggio del mouse.
- Placeholder a scheletro (shimmer) per news, magazzino e schede; versione statica con prefers-reduced-motion.

## 0.9.4 — 04/12/2026

Signature solo nel Database

**Miglioramenti**

- Le signature dei minerali compaiono solo nella scheda Minerali del Database; rimosse da crafting, blueprint e assistente IA.

## 0.9.3 — 04/12/2026

Unità dei materiali

**Correzioni**

- Materiali usati come item nei blueprint espressi in pezzi (Dolivine, Hadanite, Sadaryx, Beradom, Aphorite, Glacosite, Janalite, Feynmaline, Carinite, Saldynium); risorse in SCU.
- Craft Planner, blueprint e suggerimenti mostrano l’unità di ogni materiale. Quantità di gioco invariate.

## 0.9.2 — 04/12/2026

Revisione dei crafting dai blueprint

**Correzioni**

- Ingredienti di tipo item aggiunti (es. Feynmaline 170 per FR-86, Beradom 20 per Guardian, Sadaryx per laser e scraper, Dolivine per i fucili FPS).
- Gradi e taglie allineati ai dati di gioco (Bolt B, Surveyor C, Obscura C; FullSpec-Go, Surveyor-Go, BroadSpec-Go in S0).
- Nomi allineati ai blueprint. Classe e priorità curate a mano invariate.

## 0.9.1 — 04/12/2026

Materiali, radar e signature mancanti

**Novità**

- Materiali: Carinite (Pure), Jaclium, Valakkar (Juvenile, Adult, Apex; normali e irradiati), Kopion Horn, Yormandi Tongue ed Eye. Solo quantità, nessun livello di qualità.
- Radar: 62 totali, 52 nuovi, dai dati di gioco.
- Signature confermate da starcitizen.tools per Carinite (Pure) e Jaclium (3000).

## 0.9.0 — 04/12/2026

Database: presenze, signature e backup

**Novità**

- Eventi: nomi di chi ha risposto Parteciperò, Forse e Non posso, con conteggio, visibili a tutti i membri.
- Signature di 33 minerali su 40, valori incrociati da più fonti; per 7 minerali nessuna fonte riporta un valore.
- Backup giornaliero del database: tabella backups (lettura solo admin), funzione make_backup(label), job pg_cron alle 02:30 UTC, retention 30 giorni.

## 0.8.2 — 04/12/2026

Avviso eventi affidabile e tooltip del menu

**Correzioni**

- Controllo di riserva ogni 30 secondi: se il realtime non consegna un evento di un altro membro, la pagina lo rileva e mostra avviso e lampeggio.
- Desktop: il contenuto della barra non supera 1240 px; il pulsante del tema resta su una riga.
- Desktop: nome della scheda al passaggio del mouse o con Tab, senza spostare la barra.

## 0.8.1 — 04/12/2026

Barra di navigazione su una riga

**Correzioni**

- Desktop: barra su una riga; tra 701 e 1180 px le voci mostrano solo l’icona, con nome accessibile.
- Regressione corretta: scorrimento orizzontale su desktop e campo IA fuori schermo; sotto 1600 px il nome del sito si nasconde.
- Countdown al prossimo evento più grande, sotto la barra, visibile durante lo scorrimento.

## 0.8.0 — 04/12/2026

Eventi in evidenza e avvisi in tempo reale

**Novità**

- Canale Supabase Realtime sulla tabella events: avviso quando un membro crea un evento, con pulsante Apri e aggiornamento della lista.
- Scheda Eventi come voce di primo livello dopo Home; lampeggia finché non viene aperta, con contatore.
- Barra fissa con countdown al prossimo evento o IN CORSO, aggiornato in tempo reale e ogni minuto.

## 0.7.4 — 04/12/2026

Pulizia della configurazione

**Correzioni**

- config.js: il commento punta al codice versionato, non più a un file locale GUIDA.md.

## 0.7.3 — 04/12/2026

Promemoria eventi solo via Discord

**Modifiche**

- Rimosso il canale email (Resend) da promemoria e preferenze.
- La funzione event-reminders invia solo messaggi privati Discord.

**Infrastruttura**

- Codice della funzione versionato in supabase/functions.

## 0.7.2 — 04/12/2026

Database riattivato

**Correzioni**

- Ripristinata la cartella data/ (443 file: oggetti, navi, componenti, blueprint, missioni, minerali) in public/data.
- Rimossa la modalità manutenzione della scheda Database.

## 0.7.1 — 04/12/2026

Controllo automatico su ogni pull request

**Infrastruttura**

- Workflow GitHub: avvio del sito in locale ed esecuzione di tests/sim.js; il check sim fallisce se un test non passa.

## 0.7.0 — 04/12/2026

Eventi di mining e hauling

**Novità**

- Scheda Eventi in Home: creazione per i membri verificati e approvati.
- Disponibilità per evento (Parteciperò / Forse / Non posso).
- Preferenze di notifica Discord per ciascun membro.
- Test di simulazione per creazione evento e RSVP.

## 0.6.1 — 04/12/2026

Database in manutenzione

**Correzioni**

- Quando i dati non sono disponibili, la scheda Database mostra un messaggio di manutenzione invece di dati mancanti.

## 0.6.0 — 04/12/2026

Mobile compatto, chat in testata e simulazione

**Novità**

- Chat: pulsante nella testata, non più fisso sopra i contenuti.
- Suite di simulazione tests/sim.js con database finto (tests/fake-supabase.js), 49 controlli iniziali.
- CHANGELOG.md nel repository.

**Mobile**

- Spazi compattati e nessuno scorrimento orizzontale; brand più piccolo sui telefoni stretti.

**Infrastruttura**

- La simulazione segnala 404 sui file statici e i messaggi di errore nelle schede.

## 0.5.0 — 04/12/2026

Installazione come app

**Novità**

- Manifest web: il sito si installa come app dal telefono.

## 0.4.2 — 04/12/2026

Logo originale

**Correzioni**

- Ripristinato logo.jpg originale; rimosso logo.svg.
- Logo più grande e statico, senza animazione del disco.

## 0.4.1 — 04/12/2026

Logo: nave e scritta

**Miglioramenti**

- Nave più grande e scritta THE BLACK HOLE nel logo.

## 0.4.0 — 04/12/2026

Grafica beta

**Novità**

- Logo vettoriale senza animazioni: anello di accrescimento, buco nero, cornice in acciaio. Dimensione 50 px in testata e 260 px in home.

**Miglioramenti**

- Interfaccia più leggera: rimossi animazione del disco, campo stellato, backdrop-filter e ombre multiple del titolo.

## 0.3.1 — 04/12/2026

Pulsante chat riparato

**Correzioni**

- Rimosso il markup statico salvato dal browser: la chat veniva creata solo se il pulsante non esisteva, quindi restava senza gestori di eventi.

## 0.3.0 — 04/12/2026

Ripristino della versione live

**Novità**

- Assistente IA Event Horizon, chat, hangar, profilo, schede Database e Siti utili riportati nel repository, dove su main non erano presenti.
- News lette prima dalla tabella news (aggiornata da sync-news), poi dall’API della community.

**Infrastruttura**

- CDN Supabase, font Google e logo.jpg al posto dei riferimenti locali; chiave IA in config.js. Il deploy da GitHub non perde più funzioni.

## 0.2.1 — 04/12/2026

Documentazione e blocco preview

**Infrastruttura**

- README con struttura del repository e procedura di pubblicazione.
- wrangler.toml: blocco [previews], richiesto da Cloudflare per le pull request.

## 0.2.0 — 04/12/2026

Sito statico su Cloudflare Workers e News RSI

**Novità**

- Sezione News alimentata ogni giorno dai Comm-Link RSI: edge function sync-news, idempotente, con limite di 20 minuti; pg_cron alle 06:17 UTC.
- File del sito in public/; il Worker pubblica solo public/, così codice Supabase e documentazione non sono esposti.
- Deploy continuo: ogni merge su main viene pubblicato.

## 0.1.1 — 04/12/2026

Correzioni al database

**Correzioni**

- Rimossa la chiamata rpc(claim_import): la funzione non esiste nel database e il risultato veniva ignorato.
- all(): ORDER BY sulle chiavi primarie, così la paginazione a blocchi da 1000 righe non salta né duplica dati.

## 0.1.0 — 03/12/2026

Primo caricamento

**Novità**

- Primi file del sito: index.html, config.js, catalog.json, logo.jpg.
- Configurazione di Supabase (URL e chiave pubblicabile) in config.js.
