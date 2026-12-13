-- The daily backup now also includes the hangar usage history (logs table).
-- No other change.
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
    'logs', (select coalesce(jsonb_agg(l), '[]'::jsonb) from public.logs l)
  );
  insert into public.backups (label, payload, size_bytes)
  values (p_label, v_payload, octet_length(v_payload::text))
  returning id into v_id;

  -- keep 30 days of automatic backups
  delete from public.backups
  where label = 'auto' and created_at < now() - interval '30 days';

  return v_id;
end;
$function$;
