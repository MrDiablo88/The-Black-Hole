-- Backup giornaliero del database (tabelle principali) con retention di 30 giorni.
-- Eseguito ogni notte alle 02:30 UTC tramite pg_cron.
-- Per ripristinare: select payload->'members' from public.backups where id = <id>;
-- (le righe di ogni tabella sono array JSON in payload).

create table if not exists public.backups (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  label text not null default 'auto',
  payload jsonb not null,
  size_bytes int not null default 0
);
alter table public.backups enable row level security;
drop policy if exists backups_admin_select on public.backups;
create policy backups_admin_select on public.backups for select to authenticated using ((select public.is_admin()));

create or replace function public.make_backup(p_label text default 'auto')
returns bigint
language plpgsql
security definer
set search_path = public
as $$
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
    'bp', (select coalesce(jsonb_agg(b), '[]'::jsonb) from public.bp b)
  );
  insert into public.backups (label, payload, size_bytes)
  values (p_label, v_payload, octet_length(v_payload::text))
  returning id into v_id;

  -- conserva 30 giorni di backup automatici
  delete from public.backups
  where label = 'auto' and created_at < now() - interval '30 days';

  return v_id;
end;
$$;

revoke all on function public.make_backup(text) from public, anon, authenticated;

select cron.unschedule('backup-giornaliero') where exists (select 1 from cron.job where jobname = 'backup-giornaliero');
select cron.schedule('backup-giornaliero', '30 2 * * *', $$select public.make_backup('auto')$$);
