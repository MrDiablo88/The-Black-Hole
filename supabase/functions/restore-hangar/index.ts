import { createClient } from "npm:@supabase/supabase-js@2";

// The site (another origin) calls this function from the browser: CORS headers and the OPTIONS preflight are required.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

// Restores one hangar file from a safety copy. Owner only.
// The current version is saved as a new copy before being overwritten, so nothing is lost.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "metodo non valido" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth) return json({ error: "accesso negato" }, 401);

  // check that the caller is the owner, using their own token
  const userSb = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: isOwner, error: adErr } = await userSb.rpc("is_owner");
  if (adErr || isOwner !== true) return json({ error: "solo il proprietario può ripristinare" }, 403);

  const body = await req.json().catch(() => null);
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) return json({ error: "copia non valida" }, 400);

  const sb = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: copy, error: cErr } = await sb.from("hangar_backup_log").select("name,path,etag,size_bytes").eq("id", id).maybeSingle();
  if (cErr) return json({ error: cErr.message }, 500);
  if (!copy) return json({ error: "copia non trovata" }, 404);

  const { data: blob, error: dErr } = await sb.storage.from("backups").download(copy.path);
  if (dErr || !blob) return json({ error: "copia non leggibile: " + (dErr?.message ?? "vuota") }, 500);

  // keep the current version (if any) as a copy before overwriting it
  const { data: current } = await sb.storage.from("hangar").download(copy.name);
  if (current) {
    const safePath = copy.name + "@prima-del-ripristino-" + new Date().toISOString().replace(/[:.]/g, "-");
    const { error: sErr } = await sb.storage.from("backups").upload(safePath, current, { upsert: false, contentType: current.type || "application/octet-stream" });
    if (sErr) return json({ error: "salvataggio della versione attuale fallito: " + sErr.message }, 500);
    await sb.from("hangar_backup_log").insert({ name: copy.name, etag: "pre-ripristino-" + Date.now(), path: safePath, size_bytes: current.size });
  }

  const { error: uErr } = await sb.storage.from("hangar").upload(copy.name, blob, { upsert: true, contentType: blob.type || "application/octet-stream" });
  if (uErr) return json({ error: "ripristino fallito: " + uErr.message }, 500);

  return json({ restored: copy.name });
});
