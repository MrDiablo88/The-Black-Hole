import { createClient } from "npm:@supabase/supabase-js@2";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
class HttpError extends Error {
  constructor(msg: string, public status: number) { super(msg); }
}

// Event reminders via Discord direct message.
// Scheduled with pg_cron every 15 minutes. Requires the DISCORD_BOT_TOKEN secret.
// Optional CRON_SECRET: when set, calls without the same value in the x-cron-secret header are refused.
// A notice is claimed in event_notices BEFORE the message is sent (primary key event_id, member_id, channel, kind),
// so two runs, or a failed read, can never send the same reminder twice.
Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (secret && req.headers.get("x-cron-secret") !== secret) return json({ error: "non autorizzato" }, 403);
  const botToken = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!botToken) return json({ error: "DISCORD_BOT_TOKEN mancante" }, 500);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const now = new Date();
  const in1h = new Date(now.getTime() + 3600e3);
  const in24h = new Date(now.getTime() + 24 * 3600e3);

  const { data: events, error: eErr } = await sb.from("events").select("id,kind,title,location,starts_at").gt("starts_at", now.toISOString()).lte("starts_at", in24h.toISOString());
  if (eErr) return json({ error: eErr.message }, 500);
  if (!events?.length) return json({ sent: 0, events: 0 });

  // every read must succeed: a missing list would mean "nobody to notify" or "nothing sent yet"
  const ids = events.map((e) => e.id);
  const [mRes, rRes, nRes] = await Promise.all([
    sb.from("members").select("id,handle,notify_discord").eq("approved", true),
    sb.from("event_rsvp").select("event_id,member_id,status").in("event_id", ids),
    sb.from("event_notices").select("event_id,member_id,channel,kind").in("event_id", ids),
  ]);
  for (const [name, r] of [["members", mRes], ["event_rsvp", rRes], ["event_notices", nRes]] as const) {
    if (r.error) return json({ error: `${name}: ${r.error.message}` }, 500);
  }
  const members = mRes.data ?? [], rsvps = rRes.data ?? [], notices = nRes.data ?? [];

  const discordIds = new Map<string, string>();
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return json({ error: "utenti: " + error.message }, 500);
    if (!data?.users?.length) break;
    for (const u of data.users) {
      const d: any = u.identities?.find((i) => i.provider === "discord");
      const id = d?.identity_data?.provider_id ?? d?.identity_data?.sub ?? d?.id;
      if (id) discordIds.set(u.id, id);
    }
    if (data.users.length < 1000) break;
  }

  const errors: string[] = [];
  let sent = 0;
  for (const ev of events) {
    const start = new Date(ev.starts_at);
    const kind = start <= in1h ? "reminder1h" : "reminder24h";
    const when = start.toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" });
    const label = ev.kind === "mining" ? "Mining" : "Hauling";
    const text = `Promemoria evento ${label}: ${ev.title}\nQuando: ${when}${ev.location ? `\nDove: ${ev.location}` : ""}`;

    for (const m of members) {
      if (!m.notify_discord) continue;
      if (rsvps.some((r) => r.event_id === ev.id && r.member_id === m.id && r.status === "no")) continue;
      const discordId = discordIds.get(m.id);
      if (!discordId) continue;
      if (notices.some((n) => n.event_id === ev.id && n.member_id === m.id && n.channel === "discord" && n.kind === kind)) continue;

      // claim first: only the run that inserts the row sends the message
      const key = { event_id: ev.id, member_id: m.id, channel: "discord", kind };
      const { data: claimed, error: cErr } = await sb.from("event_notices")
        .upsert(key, { onConflict: "event_id,member_id,channel,kind", ignoreDuplicates: true }).select("event_id");
      if (cErr) { errors.push(`${ev.id}/${m.handle}: ${cErr.message}`); continue; }
      if (!claimed?.length) continue;
      try {
        const dm = await fetch("https://discord.com/api/v10/users/@me/channels", { method: "POST", headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ recipient_id: discordId }) });
        if (!dm.ok) throw new HttpError(`discord dm ${dm.status}`, dm.status);
        const ch = await dm.json();
        const msg = await fetch(`https://discord.com/api/v10/channels/${ch.id}/messages`, { method: "POST", headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ content: text }) });
        if (!msg.ok) throw new HttpError(`discord msg ${msg.status}`, msg.status);
        sent++;
      } catch (err) {
        // temporary failure (network, rate limit, Discord down): release the claim so the next run retries.
        // Permanent refusals (e.g. 403, direct messages closed) stay claimed: no retry every 15 minutes.
        const status = err instanceof HttpError ? err.status : 0;
        if (status === 0 || status === 429 || status >= 500) await sb.from("event_notices").delete().match(key);
        errors.push(`${ev.id}/${m.handle}: ${(err as Error).message}`);
      }
    }
  }
  return json({ sent, events: events.length, errors });
});
