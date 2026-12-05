import { createClient } from "npm:@supabase/supabase-js@2";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

// Copia dei file del bucket "hangar" nel bucket privato "backups".
// Copia solo i file nuovi o modificati (chiave: nome + etag). Tiene le copie degli ultimi 7 giorni.
// Pianificata con pg_cron ogni notte. Senza autenticazione come le altre funzioni: può solo copiare file in un bucket privato.
Deno.serve(async () => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  const { data: objs, error: oErr } = await sb.rpc("hangar_objects");
  if (oErr) return json({ error: oErr.message }, 500);

  const { data: done, error: lErr } = await sb.from("hangar_backup_log").select("name,etag");
  if (lErr) return json({ error: lErr.message }, 500);
  const seen = new Set((done ?? []).map((r) => r.name + "|" + r.etag));

  let copied = 0;
  let skipped = 0;
  const errors: string[] = [];
  for (const o of (objs ?? []) as { name: string; etag: string | null; size_bytes: number | null }[]) {
    const etag = o.etag ?? String(o.size_bytes ?? 0);
    if (seen.has(o.name + "|" + etag)) { skipped++; continue; }

    const { data: blob, error: dErr } = await sb.storage.from("hangar").download(o.name);
    if (dErr || !blob) { errors.push(o.name + ": " + (dErr?.message ?? "file vuoto")); continue; }

    const path = o.name + "@" + new Date().toISOString().replace(/[:.]/g, "-");
    const { error: uErr } = await sb.storage.from("backups").upload(path, blob, { upsert: false, contentType: blob.type || "application/octet-stream" });
    if (uErr) { errors.push(o.name + " (upload): " + uErr.message); continue; }

    const { error: iErr } = await sb.from("hangar_backup_log").insert({ name: o.name, etag, path, size_bytes: o.size_bytes });
    if (iErr) { errors.push(o.name + " (registro): " + iErr.message); continue; }

    seen.add(o.name + "|" + etag);
    copied++;
  }

  // Pulizia: elimina le copie più vecchie di 7 giorni. Resta sempre l'ultima copia di ogni file
  // ancora presente nel magazzino, così un file non modificato non perde la sua copia di sicurezza.
  const cutoffMs = Date.now() - 7 * 864e5;
  const { data: all, error: aErr } = await sb.from("hangar_backup_log").select("id,name,path,created_at").order("created_at", { ascending: false });
  if (aErr) return json({ copied, skipped, errors: [...errors, "pulizia: " + aErr.message] }, 500);
  const live = new Set((objs ?? []).map((o: { name: string }) => o.name));
  const latest = new Map<string, number>();
  for (const r of all ?? []) if (!latest.has(r.name)) latest.set(r.name, r.id);
  const toDelete = (all ?? []).filter((r) => new Date(r.created_at).getTime() < cutoffMs && !(live.has(r.name) && latest.get(r.name) === r.id));

  let purged = 0;
  for (let i = 0; i < toDelete.length; i += 100) {
    const batch = toDelete.slice(i, i + 100);
    const { error: rmErr } = await sb.storage.from("backups").remove(batch.map((r) => r.path));
    if (rmErr) { errors.push("pulizia (file): " + rmErr.message); continue; }
    const { error: dlErr } = await sb.from("hangar_backup_log").delete().in("id", batch.map((r) => r.id));
    if (dlErr) { errors.push("pulizia (registro): " + dlErr.message); continue; }
    purged += batch.length;
  }

  return json({ copied, skipped, purged, errors });
});
