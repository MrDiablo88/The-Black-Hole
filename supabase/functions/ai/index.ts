// The Black Hole · funzione IA (Supabase Edge Function, Deno)
// Fa da ponte sicuro tra il sito e Cloudflare Workers AI (piano GRATUITO: 10.000 "neuroni" al giorno
// per tutto l'account). Il token resta qui, mai nel browser. Solo i membri APPROVATI possono usarla,
// con un limite di richieste al giorno per membro.
//
// Segreti da impostare (Supabase > Edge Functions > Secrets):
//   CF_ACCOUNT_ID    (obbligatorio)  Account ID di Cloudflare
//   CF_API_TOKEN     (obbligatorio)  token API con permesso "Workers AI"
//   AI_MODEL         (facoltativo)   modello, default @cf/zai-org/glm-4.7-flash
//   AI_DAILY_LIMIT   (facoltativo)   richieste al giorno per membro, default 40
// SUPABASE_URL e SUPABASE_ANON_KEY sono già presenti in automatico.

import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = Deno.env.get("AI_MODEL") || "@cf/zai-org/glm-4.7-flash";
const DAILY = Number(Deno.env.get("AI_DAILY_LIMIT") || 40);
const ACCOUNT = Deno.env.get("CF_ACCOUNT_ID") || "";
const TOKEN = Deno.env.get("CF_API_TOKEN") || "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class UserError extends Error {
  constructor(msg: string, public status = 400, public code = "input") { super(msg); }
}

// ---------------------------------------------------------------- istruzioni
const SYSTEM_CHAT = `Sei "Event Horizon", l'assistente IA della squadriglia di Star Citizen "The Black Hole", dentro il sito privato della squadriglia.
Rispondi SEMPRE in italiano, in modo diretto e amichevole, dando del tu.
The Black Hole è una "squadriglia": un gruppo di amici che fa parte di una org più grande. Chiamala sempre squadriglia, mai org.

REGOLE
- Hai strumenti che leggono i dati veri del sito: database estratto dai file del gioco (oggetti, navi, componenti, blueprint con ricette, missioni, punti di estrazione dei minerali) e dati della squadriglia (magazzino condiviso, blueprint dei membri, voci "da usare", log, membri).
- Per QUALSIASI domanda su dati di gioco o della squadriglia, chiama prima gli strumenti adatti. Non inventare mai numeri, luoghi, ricette o statistiche: se uno strumento non trova niente, dillo.
- I nomi nel gioco sono in inglese: cerca con il nome inglese (es. "Quantainium", "Palatino", "Carrack"). Se l'utente scrive un termine italiano (es. "elmo", "scudo", "fucile"), traducilo in inglese prima di cercare (helmet, shield, rifle).
- Per una ricetta: prima cerca_blueprint, poi ricetta_blueprint con gli id trovati. Confronta il fabbisogno con le scorte di squadriglia, dì cosa manca e dove minarlo. Se un membro possiede il blueprint, suggerisci di chiedere a lui.
- Per domande generali su Star Citizen non coperte dagli strumenti rispondi con ciò che sai, avvisando che il gioco cambia spesso.
- Non conosci i prezzi di mercato in tempo reale: rimanda a UEX Corp o SC Trade Tools.
- Non puoi modificare dati: spiega dove farlo nel sito (Il mio magazzino, Da usare, Blueprint).

STILE: risposte brevi e pratiche in Markdown semplice: **grassetto**, elenchi, piccole tabelle quando confronti valori.`;

const TASKS: Record<string, { system: string; max: number; maxIn: number }> = {
  traduci: {
    system: `Traduci in italiano il testo che ricevi: è una descrizione presa dai file del videogioco Star Citizen.
Mantieni in inglese i nomi propri (produttori, modelli, luoghi, nomi di oggetti e navi) e le sigle. Mantieni gli a capo. Traduci le etichette in modo naturale ("Manufacturer:" diventa "Produttore:", "Item Type:" diventa "Tipo:").
Rispondi SOLO con la traduzione, senza commenti né virgolette.`,
    max: 2000,
    maxIn: 8000,
  },
  bio: {
    system: `Scrivi la bio del profilo di un membro della squadriglia di Star Citizen "The Black Hole", in italiano, in prima persona, tono amichevole e un po' spaziale.
Usa solo le informazioni ricevute, senza inventare fatti. Massimo 260 caratteri, niente hashtag, al massimo un'emoji. Rispondi SOLO con il testo della bio.`,
    max: 400,
    maxIn: 2000,
  },
  briefing: {
    system: `Sei l'ufficiale di bordo della squadriglia di Star Citizen "The Black Hole". Ricevi in JSON i dati recenti della squadriglia.
Scrivi in italiano un briefing breve (massimo 120 parole) in Markdown: una prima riga di titolo in **grassetto**, poi da 3 a 5 punti elenco su cosa è successo e cosa conviene fare (es. minerali da raccogliere, chi sta craftando cosa). Usa solo i dati ricevuti, cita i nomi dei membri quando è utile. Niente saluti finali.`,
    max: 800,
    maxIn: 12000,
  },
};

// ---------------------------------------------------------------- strumenti (eseguiti nel browser del membro)
const obj = (props: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties: props, required });
const s = (description: string) => ({ type: "string", description });
const CAT = { type: "string", enum: ["navi", "componenti", "oggetti", "missioni"] };
const fn = (name: string, description: string, parameters: unknown) => ({ type: "function", function: { name, description, parameters } });
const TOOLS = [
  fn("cerca_blueprint", "Cerca blueprint (ricette di crafting) per nome, tipo o pezzo di armatura. Restituisce fino a 25 risultati con id, nome, tipo e materiali. Usalo prima di ricetta_blueprint.",
    obj({ query: s("Parole in inglese, es. 'palatino arms', 'shield', 'P4-AR'") }, ["query"])),
  fn("ricetta_blueprint", "Dettagli di uno o più blueprint: materiali per livello, tempo di crafting, come si sbloccano, chi nella squadriglia lo possiede e confronto fabbisogno/scorte di squadriglia. Passa gli id di cerca_blueprint (per un set di armatura tutti i pezzi).",
    obj({ ids: { type: "array", items: { type: "string" }, description: "Id dei blueprint (max 8)" } }, ["ids"])),
  fn("dove_minerale", "Dove si estrae un minerale: luoghi per tipo di estrazione (nave, a mano, ROC) con percentuali, più le scorte nel magazzino di squadriglia e dell'utente.",
    obj({ nome: s("Nome del minerale in inglese, es. 'Quantainium', 'Taranite'") }, ["nome"])),
  fn("magazzino_org", "Magazzino condiviso della squadriglia: articoli con quantità totale, chi li possiede e quanto è prenotato 'da usare'. Filtrabile per testo e per membro; senza filtri dà un riepilogo e gli articoli più abbondanti.",
    obj({ query: s("Testo da cercare nel nome (facoltativo)"), membro: s("Nome del membro (facoltativo)") })),
  fn("cosa_craftare", "Prodotti del Craft Planner craftabili ADESSO con i minerali del magazzino di squadriglia, con quanti pezzi, più quelli a cui manca un solo minerale.",
    obj({ tipologia: s("Filtro facoltativo sulla tipologia, es. 'Quantum Drive'") })),
  fn("cerca_database", "Cerca nel database del gioco. categoria: 'navi', 'componenti' (componenti nave con statistiche), 'oggetti' (armi FPS, armature, cibo, altro), 'missioni'. Fino a 20 risultati con id.",
    obj({ categoria: CAT, query: s("Parole da cercare (nome, produttore, tipo)"), ordina: { type: "string", enum: ["rilevanza", "ricompensa"], description: "Solo missioni: 'ricompensa' = dalla più pagata" } }, ["categoria", "query"])),
  fn("dettaglio_database", "Scheda completa di un elemento trovato con cerca_database. Passa la stessa categoria e l'id.",
    obj({ categoria: CAT, id: s("Id restituito da cerca_database") }, ["categoria", "id"])),
  fn("membri_org", "Membri approvati della squadriglia con ruolo, specializzazioni, nave preferita e quanti articoli e blueprint hanno. Con 'nome' restituisce anche magazzino e blueprint di quel membro.",
    obj({ nome: s("Nome del membro (facoltativo)") })),
  fn("attivita_org", "Attività recente della squadriglia: ultimi utilizzi dal log (chi ha usato cosa e per cosa) e voci 'da usare' aperte.",
    obj({ giorni: { type: "integer", description: "Giorni indietro (default 14, max 90)" } })),
];

// ---------------------------------------------------------------- Cloudflare Workers AI
async function runAI(body: Record<string, unknown>) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/ai/run/${MODEL}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) {
    const msg = (j.errors || []).map((e: any) => e.message).join("; ") || `HTTP ${r.status}`;
    console.error("Workers AI:", r.status, msg);
    if (r.status === 401 || r.status === 403) throw new UserError("Token Cloudflare non valido o senza permesso Workers AI.", 503, "no_key");
    if (/neuron|allocation|quota|daily/i.test(msg) || r.status === 429)
      throw new UserError("La quota gratuita di IA di oggi è finita per tutta la squadriglia: si rinnova alle 01:00 (ora italiana, le 02:00 con l'ora legale).", 429, "quota");
    throw new UserError("Errore del servizio IA di Cloudflare: " + msg, 502, "api");
  }
  return j.result ?? j;
}
// accetta sia la risposta in stile OpenAI (choices) sia quella "nativa" (response + tool_calls)
function parseOut(res: any) {
  const ch = res?.choices?.[0], m = ch?.message || {};
  // il ragionamento interno del modello (se presente nel testo) non va mostrato al membro
  const text = String(m.content ?? res?.response ?? "").replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();
  const raw = m.tool_calls || res?.tool_calls || [];
  const calls = raw.map((c: any, i: number) => {
    const f = c.function || c;
    let args = f.arguments ?? {};
    if (typeof args === "string") { try { args = JSON.parse(args || "{}"); } catch { args = {}; } }
    return { id: String(c.id || `call_${Date.now()}_${i}`), name: String(f.name || ""), args };
  }).filter((c: any) => c.name);
  return { text, calls, stop: String(ch?.finish_reason || (calls.length ? "tool_calls" : "stop")) };
}

// ---------------------------------------------------------------- server
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Metodo non consentito" }, 405);
  if (!ACCOUNT || !TOKEN) return json({ error: "IA non configurata: mancano i segreti CF_ACCOUNT_ID e CF_API_TOKEN.", code: "no_key" }, 503);

  // 1. chi chiama? Deve essere un membro approvato.
  const auth = req.headers.get("Authorization") || "";
  // la chiave pubblica arriva dal sito stesso (header "apikey"): funziona sia con le chiavi nuove "publishable" sia con la vecchia "anon"
  const apikey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!apikey || !auth) return json({ error: "Accesso richiesto" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, apikey, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (!u?.user) return json({ error: "Accesso richiesto" }, 401);
  const { data: ok } = await sb.rpc("is_approved");
  if (!ok) return json({ error: "Solo i membri approvati possono usare l'IA" }, 403);

  // 2. limite giornaliero per membro (la quota gratuita è condivisa da tutta la squadriglia)
  const { data: used, error: ue } = await sb.rpc("ai_bump");
  if (ue) return json({ error: "Manca lo script ia.sql nel database: " + ue.message, code: "no_sql" }, 503);
  // il sito mostra a ogni membro quante richieste gli restano oggi
  const quota = { used: Math.min(Number(used), DAILY), limit: DAILY };
  if (Number(used) > DAILY) return json({ error: `Hai usato le tue ${DAILY} richieste IA di oggi (la quota gratuita è condivisa da tutta la squadriglia). Si rinnovano all'01:00 (le 02:00 con l'ora legale).`, code: "limit", quota }, 429);

  try {
    const body = await req.json().catch(() => { throw new UserError("Richiesta non valida"); });
    if (body.mode === "chat") return json({ ...(await chat(body.messages)), quota });
    if (body.mode === "task") return json({ ...(await task(String(body.task || ""), String(body.input || ""))), quota });
    throw new UserError("Modalità sconosciuta");
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message, code: e.code, quota }, e.status);
    console.error(e);
    return json({ error: "Errore interno della funzione IA" }, 500);
  }
});

// Il sito manda la conversazione in un formato semplice; qui diventa il formato del modello.
//   {role:"user", content} · {role:"assistant", content, tool_calls:[{id,name,args}]} · {role:"tool", tool_call_id, content}
function toModel(messages: any[]) {
  return messages.map((m) => {
    if (m.role === "user") return { role: "user", content: String(m.content || "") };
    if (m.role === "tool") return { role: "tool", tool_call_id: String(m.tool_call_id || ""), content: String(m.content || "") };
    if (m.role === "assistant") {
      const out: any = { role: "assistant", content: String(m.content || "") };
      if (Array.isArray(m.tool_calls) && m.tool_calls.length)
        out.tool_calls = m.tool_calls.map((c: any) => ({ id: String(c.id), type: "function", function: { name: String(c.name), arguments: JSON.stringify(c.args || {}) } }));
      return out;
    }
    throw new UserError("Messaggio non valido");
  });
}

async function chat(messages: unknown) {
  if (!Array.isArray(messages) || !messages.length) throw new UserError("Conversazione vuota");
  if (messages.length > 80 || JSON.stringify(messages).length > 300_000)
    throw new UserError("La conversazione è troppo lunga: premi “Nuova chat” per ricominciare.");
  const res = await runAI({
    messages: [{ role: "system", content: SYSTEM_CHAT }, ...toModel(messages)],
    tools: TOOLS,
    max_completion_tokens: 4000,
    temperature: 0.4,
  });
  return parseOut(res);
}

async function task(name: string, input: string) {
  const t = TASKS[name];
  if (!t) throw new UserError("Compito sconosciuto");
  if (!input.trim()) throw new UserError("Testo vuoto");
  if (input.length > t.maxIn) throw new UserError("Testo troppo lungo");
  const res = await runAI({
    messages: [{ role: "system", content: t.system }, { role: "user", content: input }],
    max_completion_tokens: t.max,
    temperature: 0.4,
    chat_template_kwargs: { enable_thinking: false }, // compiti semplici: niente ragionamento, si consumano meno neuroni
  });
  return { text: parseOut(res).text };
}
