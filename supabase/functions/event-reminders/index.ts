import { createClient } from "npm:@supabase/supabase-js@2";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

// Promemoria eventi via messaggio privato Discord (solo Discord, nessuna email).
// Pianificata con pg_cron ogni 15 minuti. Richiede il segreto DISCORD_BOT_TOKEN.
Deno.serve(async () => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const now = new Date();
  const in1h = new Date(now.getTime() + 3600e3);
  const in24h = new Date(now.getTime() + 24 * 3600e3);

  const { data: events, error: eErr } = await sb.from("events").select("id,kind,title,location,starts_at").gt("starts_at", now.toISOString()).lte("starts_at", in24h.toISOString());
  if (eErr) return json({ error: eErr.message }, 500);
  if (!events?.length) return json({ sent: 0, events: 0 });

  const ids = events.map((e) => e.id);
  const { data: members } = await sb.from("members").select("id,handle,notify_discord").eq("approved", true);
  const { data: rsvps } = await sb.from("event_rsvp").select("event_id,member_id,status").in("event_id", ids);
  const { data: notices } = await sb.from("event_notices").select("event_id,member_id,channel,kind").in("event_id", ids);

  const discordIds = new Map<string, string>();
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data?.users?.length) break;
    for (const u of data.users) {
      const d: any = u.identities?.find((i) => i.provider === "discord");
      const id = d?.identity_data?.provider_id ?? d?.identity_data?.sub ?? d?.id;
      if (id) discordIds.set(u.id, id);
    }
    if (data.users.length < 1000) break;
  }

  const botToken = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!botToken) return json({ error: "DISCORD_BOT_TOKEN mancante" }, 500);
  const errors: string[] = [];
  let sent = 0;

  for (const ev of events) {
    const start = new Date(ev.starts_at);
    const kind = start <= in1h ? "reminder1h" : "reminder24h";
    const when = start.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" });
    const label = ev.kind === "mining" ? "Mining" : "Hauling";
    const text = `Promemoria evento ${label}: ${ev.title}\nQuando: ${when}${ev.location ? `\nDove: ${ev.location}` : ""}`;

    for (const m of members ?? []) {
      if (!m.notify_discord) continue;
      if (rsvps?.some((r) => r.event_id === ev.id && r.member_id === m.id && r.status === "no")) continue;
      const discordId = discordIds.get(m.id);
      if (!discordId) continue;
      if (notices?.some((n) => n.event_id === ev.id && n.member_id === m.id && n.channel === "discord" && n.kind === kind)) continue;
      try {
        const dm = await fetch("https://discord.com/api/v10/users/@me/channels", { method: "POST", headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ recipient_id: discordId }) });
        if (!dm.ok) throw new Error(`discord dm ${dm.status}`);
        const ch = await dm.json();
        const msg = await fetch(`https://discord.com/api/v10/channels/${ch.id}/messages`, { method: "POST", headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ content: text }) });
        if (!msg.ok) throw new Error(`discord msg ${msg.status}`);
        await sb.from("event_notices").insert({ event_id: ev.id, member_id: m.id, channel: "discord", kind });
        sent++;
      } catch (err) {
        errors.push(`${ev.id}/${m.handle}: ${(err as Error).message}`);
      }
    }
  }
  return json({ sent, events: events.length, errors });
});
