// The Black Hole · annuncio degli ordini di gruppo su un canale Discord
// Il sito chiama questa funzione dopo aver pubblicato un ordine ({order_id, event:"new"}) o averlo chiuso ({order_id, event:"done"}).
// Il testo è costruito qui dai dati dell'ordine (letti con il token dell'utente, quindi con le regole RLS): il client non può
// far scrivere frasi a piacere. Richiede il segreto DISCORD_ORDERS_WEBHOOK (URL del webhook del canale); se manca risponde
// {sent:false} senza errori e il sito continua a funzionare.
// Deploy: Supabase > Edge Functions > order-discord (verify_jwt = true).

import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const SITE = "https://the-black-hole.blackhole-sc.workers.dev/#/ord";
const clean = (s: unknown) => String(s ?? "").replace(/[`*_~|>@\r\n]+/g, " ").trim().slice(0, 200);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "metodo non consentito" }, 405);
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "non autenticato" }, 401);
  let body: { order_id?: string; event?: string };
  try { body = await req.json(); } catch { return json({ error: "richiesta non valida" }, 400); }
  const event = body.event;
  if (!body.order_id || (event !== "new" && event !== "done")) return json({ error: "richiesta non valida" }, 400);

  const hook = Deno.env.get("DISCORD_ORDERS_WEBHOOK");
  if (!hook) return json({ sent: false, reason: "webhook non configurato" });

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser();
  if (!u?.user) return json({ error: "non autenticato" }, 401);
  const { data: o } = await sb.from("craft_orders").select("id,user_id,product,spec,qty,note,status,created_at").eq("id", body.order_id).maybeSingle();
  if (!o) return json({ error: "ordine non trovato" }, 404);

  // «new» solo dall'autore e entro 10 minuti dalla pubblicazione; «done» solo se l'ordine risulta chiuso
  if (event === "new" && (o.user_id !== u.user.id || Date.now() - new Date(o.created_at).getTime() > 10 * 60_000)) return json({ sent: false, reason: "non consentito" });
  if (event === "done" && o.status !== "done") return json({ sent: false, reason: "ordine non chiuso" });

  const { data: m } = await sb.from("members").select("handle").eq("id", o.user_id).maybeSingle();
  const who = clean(m?.handle) || "Un membro";
  const what = `**${clean(o.product)}${o.spec ? " · " + clean(o.spec) : ""} × ${o.qty}**`;
  const text = event === "new"
    ? `🛠️ Nuovo ordine di gruppo di **${who}**: ${what}${o.note ? `\n> ${clean(o.note)}` : ""}\nHai materiali da prestare? Guarda i lotti consigliati: ${SITE}`
    : `✅ Ordine completato: ${what} di **${who}**.`;

  const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }) });
  if (!r.ok) return json({ sent: false, reason: `discord ${r.status}` }, 502);
  return json({ sent: true });
});
