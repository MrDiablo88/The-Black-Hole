// The Black Hole · sincronizzazione notizie da RSI (Comm-Link)
// Legge la lista pubblica dei Comm-Link e salva in public.news solo le voci nuove.
// È idempotente (ON CONFLICT DO NOTHING) e ha un limite di frequenza di 20 minuti,
// così chiamate ripetute non sovraccaricano il sito di RSI.
// Deploy: Supabase > Edge Functions > sync-news (verify_jwt = false).
// Pianificazione: pg_cron "sync-news-daily", ogni giorno alle 06:17 UTC.

import { createClient } from "npm:@supabase/supabase-js@2";

const LIST_URL = "https://robertsspaceindustries.com/comm-link";
const COOLDOWN_MIN = 20;
const MAX_ITEMS = 40;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const NAMED: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
const decodeEntities = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
   .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
   .replace(/&([a-z]+);/gi, (x, n) => NAMED[n.toLowerCase()] ?? x);

const strip = (h: string) =>
  decodeEntities(
    h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")
  ).replace(/\s+/g, " ").trim();

const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

function postedAt(text: string): string | null {
  const m = text.match(/Posted:\s*(\d+)\s*(minute|hour|day|week|month)s?\s*ago/i);
  if (!m) return null;
  const unit: Record<string, number> = { minute: 60, hour: 3600, day: 86400, week: 604800, month: 2592000 };
  return new Date(Date.now() - Number(m[1]) * unit[m[2].toLowerCase()] * 1000).toISOString();
}

// testo della voce: "post <Titolo> <commenti> Posted: N ore fa <estratto>"
function splitEntry(text: string, fallback: string): { title: string; excerpt: string | null } {
  const body = text.replace(/^(post|video)\s+/i, "");
  const m = body.match(/^(.*?)\s+\d+\s+Posted:\s*\d+\s*\w+\s*ago\s*(.*)$/i);
  if (m) {
    const title = m[1].trim() || fallback;
    const ex = m[2].trim();
    return { title, excerpt: ex && ex !== title ? ex : null };
  }
  return { title: fallback, excerpt: null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // limite di frequenza
  const { data: last } = await sb.from("news_sync_runs").select("ran_at").order("ran_at", { ascending: false }).limit(1);
  if (last?.[0] && Date.now() - new Date(last[0].ran_at).getTime() < COOLDOWN_MIN * 60000)
    return json({ skipped: true, reason: "cooldown" });

  let html = "";
  try {
    const r = await fetch(LIST_URL, { headers: { "User-Agent": "TheBlackHole-news/1.0", Accept: "text/html" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    html = await r.text();
  } catch (e) {
    await sb.from("news_sync_runs").insert({ found: 0, inserted: 0, note: ("fetch: " + String(e)).slice(0, 200) });
    return json({ error: "Lettura di RSI fallita" }, 502);
  }

  // ogni voce ha un link del tipo /comm-link/<canale>/<id>-<titolo-con-trattini>
  const re = /<a\b[^>]*href="((?:https:\/\/robertsspaceindustries\.com)?\/comm-link\/+(?:([a-z0-9-]+)\/+)?(\d+)-([^"?#\s]+))"[^>]*>([\s\S]*?)<\/a>/gi;
  const seen = new Map<number, any>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && seen.size < MAX_ITEMS) {
    const id = Number(m[3]);
    const text = strip(m[5]);
    const slugTitle = safeDecode(m[4]).replace(/-/g, " ").trim() || "Comm-Link";
    const { title, excerpt } = splitEntry(text, slugTitle);
    const prev = seen.get(id);
    if (prev && (prev.excerpt || !excerpt)) continue; // tiene il primo link con testo
    const href = m[1].startsWith("http") ? m[1] : "https://robertsspaceindustries.com" + m[1].replace(/^\/+/, "/");
    seen.set(id, {
      rsi_id: id,
      channel: (m[2] || "comm-link").slice(0, 40),
      title: title.slice(0, 200),
      excerpt: excerpt ? excerpt.slice(0, 400) : null,
      url: href.slice(0, 300),
      published_at: postedAt(text),
    });
  }

  const rows = [...seen.values()];
  let inserted = 0;
  if (rows.length) {
    const { data, error } = await sb.from("news").upsert(rows, { onConflict: "rsi_id", ignoreDuplicates: true }).select("id");
    if (error) {
      await sb.from("news_sync_runs").insert({ found: rows.length, inserted: 0, note: ("db: " + error.message).slice(0, 200) });
      return json({ error: "Salvataggio fallito" }, 500);
    }
    inserted = data?.length ?? 0;
  }
  await sb.from("news_sync_runs").insert({ found: rows.length, inserted, note: rows.length ? null : "nessun link trovato: la struttura della pagina potrebbe essere cambiata" });
  return json({ found: rows.length, inserted });
});
