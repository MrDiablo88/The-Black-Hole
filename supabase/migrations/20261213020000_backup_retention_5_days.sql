-- Backup retention: keep database snapshots for 5 days (was 30), whatever their label.
-- Same snapshot content as before; only the cleanup window changes.
create or replace function public.make_backup(p_label text default 'auto')
returns bigint
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_payload jsonb;
  v_id bigint;
begin
  v_payload := jsonb_build_object(
    'taken_at', now(),
    'members', (select coalesce(jsonb_agg(m), '[]'::jsonb) from public.members m),
    'events', (select coalesce(jsonb_agg(e), '[]'::jsonb) from public.events e),
    'event_rsvp', (select coalesce(jsonb_agg(r), '[]'::jsonb) from public.event_rsvp r),
    'event_notices', (select coalesce(jsonb_agg(n), '[]'::jsonb) from public.event_notices n),
    'chat', (select coalesce(jsonb_agg(c), '[]'::jsonb) from public.chat c),
    'plans', (select coalesce(jsonb_agg(p), '[]'::jsonb) from public.plans p),
    'photos', (select coalesce(jsonb_agg(p), '[]'::jsonb) from public.photos p),
    'stock', (select coalesce(jsonb_agg(s), '[]'::jsonb) from public.stock s),
    'bp', (select coalesce(jsonb_agg(b), '[]'::jsonb) from public.bp b),
    'logs', (select coalesce(jsonb_agg(l), '[]'::jsonb) from public.logs l),
    'craft_orders', (select coalesce(jsonb_agg(o), '[]'::jsonb) from public.craft_orders o),
    'loans', (select coalesce(jsonb_agg(l), '[]'::jsonb) from public.loans l),
    'hauls', (select coalesce(jsonb_agg(h), '[]'::jsonb) from public.hauls h),
    'haul_shares', (select coalesce(jsonb_agg(q), '[]'::jsonb) from public.haul_shares q)
  );
  insert into public.backups (label, payload, size_bytes)
  values (p_label, v_payload, octet_length(v_payload::text))
  returning id into v_id;
  delete from public.backups where created_at < now() - interval '5 days';
  return v_id;
end;
$function$;

-- Remove the snapshots that are already older than 5 days.
delete from public.backups where created_at < now() - interval '5 days';
