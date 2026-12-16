-- Safety copy of the "hangar" bucket files (hangar, photos) into a private "backups" bucket.
-- The daily database backup does not include files; this one does.

insert into storage.buckets (id, name, public)
values ('backups', 'backups', false)
on conflict (id) do nothing;

create table if not exists public.hangar_backup_log (
  id bigserial primary key,
  name text not null,
  etag text not null,
  path text not null,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  unique (name, etag)
);
alter table public.hangar_backup_log enable row level security;
drop policy if exists hbl_admin_select on public.hangar_backup_log;
create policy hbl_admin_select on public.hangar_backup_log for select to authenticated using (public.is_admin());

-- List of hangar bucket files (service role only).
create or replace function public.hangar_objects()
returns table(name text, etag text, size_bytes bigint)
language sql security definer set search_path = public, storage
as $$
  select o.name, o.metadata->>'eTag', nullif(o.metadata->>'size','')::bigint
  from storage.objects o
  where o.bucket_id = 'hangar';
$$;
revoke all on function public.hangar_objects() from public, anon, authenticated;
grant execute on function public.hangar_objects() to service_role;

-- The copy function uses the service role: it needs explicit access to the log.
grant select, insert on public.hangar_backup_log to service_role;
grant usage, select on sequence public.hangar_backup_log_id_seq to service_role;
grant delete on public.hangar_backup_log to service_role;
