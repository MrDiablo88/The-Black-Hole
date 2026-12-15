// The Black Hole · group order announcements on a Discord channel
// Called by the site after publishing ({order_id, event:"new"}) or closing ({order_id, event:"done"}) an order.
// The message is built here from the order (read with the user's token, so RLS applies): the client cannot
// inject arbitrary text. Requires the DISCORD_ORDERS_WEBHOOK secret; without it the function answers {sent:false}.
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

  // "new" only from the author within 10 minutes of publishing; "done" only if the order is closed
  if (event === "new" && (o.user_id !== u.user.id || Date.now() - new Date(o.created_at).getTime() > 10 * 60_000)) return json({ sent: false, reason: "non consentito" });
  if (event === "done" && o.status !== "done") return json({ sent: false, reason: "ordine non chiuso" });

  // one announcement per order and event (table public.order_notices, service role only):
  // repeated calls cannot flood the Discord channel
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const claim = { order_id: o.id, event };
  const { data: claimed, error: cErr } = await admin.from("order_notices").upsert(claim, { onConflict: "order_id,event", ignoreDuplicates: true }).select("order_id");
  if (cErr) return json({ sent: false, reason: "registro annunci: " + cErr.message }, 500);
  if (!claimed?.length) return json({ sent: false, reason: "già annunciato" });

  const { data: m } = await sb.from("members").select("handle").eq("id", o.user_id).maybeSingle();
  const who = clean(m?.handle) || "Un membro";
  const what = `**${clean(o.product)}${o.spec ? " · " + clean(o.spec) : ""} × ${o.qty}**`;
  const text = event === "new"
    ? `🛠️ Nuovo ordine di gruppo di **${who}**: ${what}${o.note ? `\n> ${clean(o.note)}` : ""}\nHai materiali da prestare? Guarda i lotti consigliati: ${SITE}`
    : `✅ Ordine completato: ${what} di **${who}**.`;

  const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }) });
  if (!r.ok) {
    await admin.from("order_notices").delete().match(claim); // not delivered: a later call may retry
    return json({ sent: false, reason: `discord ${r.status}` }, 502);
  }
  return json({ sent: true });
});
