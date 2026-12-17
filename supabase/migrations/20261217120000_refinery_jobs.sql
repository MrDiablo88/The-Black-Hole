-- Refinery timers: what a member left at a refinery and when it will be ready.
-- Private to the member. Short-lived data, so it is not part of the database snapshots.
create table if not exists public.refinery_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id text not null check (item_id like 'm:%' and char_length(item_id) <= 200),
  name text not null check (char_length(name) between 1 and 200),
  cat text not null check (char_length(cat) <= 60),
  qty numeric not null check (qty > 0 and qty <= 100000),
  ready_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists refinery_jobs_user_idx on public.refinery_jobs (user_id);
alter table public.refinery_jobs enable row level security;
create policy "raffineria leggi" on public.refinery_jobs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "raffineria crea" on public.refinery_jobs for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_approved()));
create policy "raffineria elimina" on public.refinery_jobs for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.refinery_jobs from anon, authenticated;
grant select, insert, delete on public.refinery_jobs to authenticated;

-- Moves a job into the member's hangar in one transaction, so it cannot be added twice.
create or replace function public.refinery_collect(p_id uuid)
returns numeric language plpgsql security invoker set search_path = public as $function$
declare j public.refinery_jobs%rowtype;
begin
  if not public.is_approved() then raise exception 'accesso non consentito'; end if;
  delete from public.refinery_jobs where id = p_id and user_id = auth.uid() returning * into j;
  if not found then raise exception 'Lavoro di raffineria non trovato'; end if;
  insert into public.stock (user_id, item_id, name, cat, qty, updated_at)
  values (j.user_id, j.item_id, j.name, j.cat, j.qty, now())
  on conflict (user_id, item_id) do update set qty = public.stock.qty + excluded.qty, updated_at = now();
  return j.qty;
end;
$function$;
revoke all on function public.refinery_collect(uuid) from public, anon;
grant execute on function public.refinery_collect(uuid) to authenticated;
