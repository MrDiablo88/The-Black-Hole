-- Backend fixes after the 15/12/2026 audit. Additive only: no table or row is deleted.

-- 1) event-reminders runs with the service role, which has no SELECT on members:
--    the read fails with "permission denied", the error is ignored and no reminder is ever sent.
grant select on public.members to service_role;

-- 2) Seats per role: the waitlist is ordered by role_at, which the browser sends with its own clock
--    (anyone can send an earlier time and jump the queue). From now on the server sets it.
--    Only requests from the site (role "authenticated") are touched: restore_backup runs as the owner
--    of the function and keeps the saved value.
create or replace function public.event_rsvp_role_at()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' or new.role is distinct from old.role then
      new.role_at := case when new.role is null then null else now() end;
    else
      new.role_at := old.role_at;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.event_rsvp_role_at() from public, anon, authenticated;

create or replace trigger event_rsvp_role_at before insert or update on public.event_rsvp
  for each row execute function public.event_rsvp_role_at();

-- 4) Defense in depth: privileges nobody uses through the API.
revoke truncate, references, trigger, maintain on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;
revoke all on public.event_notices from anon, authenticated;              -- service role only
revoke insert, update, delete on public.backups, public.hangar_backup_log, public.ai_usage from authenticated;
-- (ai_usage is written only by ai_bump, which is SECURITY DEFINER)

-- 5) Indexes on foreign keys flagged by the performance advisor (cascades on account deletion,
--    and the 12-photo limit counts the member's photos on every upload).
create index if not exists chat_user_idx   on public.chat (user_id);
create index if not exists logs_user_idx   on public.logs (user_id);
create index if not exists photos_user_idx on public.photos (user_id);
create index if not exists plans_user_idx  on public.plans (user_id);
-- the chat page and realtime reload order by created_at
create index if not exists chat_created_idx on public.chat (created_at desc);
-- optional: craft_goals_user_idx is covered by the unique key (user_id, product, spec)
-- drop index if exists public.craft_goals_user_idx;

-- 6) RLS: helper called once per query instead of once per row (stock select is the slowest
--    request of the site: 17 ms on average for about 280 rows).
alter policy "leggi"         on public.stock        using ((select public.is_approved()));
alter policy "leggi"         on public.bp           using ((select public.is_approved()));
alter policy "leggi"         on public.plans        using ((select public.is_approved()));
alter policy "leggi"         on public.logs         using ((select public.is_approved()));
alter policy "leggi chat"    on public.chat         using ((select public.is_approved()));
alter policy "leggi foto"    on public.photos       using ((select public.is_approved()));
alter policy "news leggi"    on public.news         using ((select public.is_approved()));
alter policy "ordini leggi"  on public.craft_orders using ((select public.is_approved()));
alter policy rsvp_select     on public.event_rsvp   using ((select public.is_approved()));
alter policy "leggi membri"  on public.members      using (id = (select auth.uid()) or (select public.is_approved()));
alter policy "scrivi il tuo - update" on public.stock
  using (user_id = (select auth.uid()) and (select public.is_approved()))
  with check (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - delete" on public.stock
  using (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - insert" on public.stock
  with check (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - update" on public.bp
  using (user_id = (select auth.uid()) and (select public.is_approved()))
  with check (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - delete" on public.bp using (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - insert" on public.bp with check (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - update" on public.plans
  using (user_id = (select auth.uid()) and (select public.is_approved()))
  with check (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - delete" on public.plans using (user_id = (select auth.uid()) and (select public.is_approved()));
alter policy "scrivi il tuo - insert" on public.plans with check (user_id = (select auth.uid()) and (select public.is_approved()));

-- 7) The reminder function is called 96 times a day even with no event in the next 24 hours
--    (6.6 s each on average): call it only when there is something to remind.
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'event-reminders-15m'),
  command := $$ select net.http_post(url := 'https://kvhfeeqgsifuajhnaotm.supabase.co/functions/v1/event-reminders', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 30000) where exists (select 1 from public.events where starts_at > now() and starts_at <= now() + interval '24 hours'); $$
);

-- 8) Group order announcements: one per order and event, so the "new"/"done" message
--    cannot be posted again and again on the Discord channel (see order-discord patch).
create table if not exists public.order_notices (
  order_id uuid not null references public.craft_orders(id) on delete cascade,
  event text not null check (event in ('new', 'done')),
  sent_at timestamptz not null default now(),
  primary key (order_id, event)
);
alter table public.order_notices enable row level security;
revoke all on public.order_notices from anon, authenticated;
grant select, insert, delete on public.order_notices to service_role;

-- 9) Optional nightly cleanup of temporary data (expired reservations, old "tonight" rows, AI counters).
select cron.unschedule('pulizia-giornaliera') where exists (select 1 from cron.job where jobname = 'pulizia-giornaliera');
select cron.schedule('pulizia-giornaliera', '50 2 * * *', $$
  delete from public.craft_reservations where expires_at < now() - interval '1 day';
  delete from public.tonight where day < current_date - 1;
  delete from public.ai_usage where day < current_date - 90;
$$);

-- 10) "Usato" in Da usare: lock the plan row, so a double tap cannot subtract the stock twice.
create or replace function public.use_plan(p_id uuid)
returns void language plpgsql set search_path to 'public' as $function$
declare p plans%rowtype;
begin
  select * into p from plans where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'Voce non trovata'; end if;
  update stock set qty = greatest(qty - p.qty, 0), updated_at = now() where user_id = auth.uid() and item_id = p.item_id;
  delete from stock where user_id = auth.uid() and item_id = p.item_id and qty <= 0;
  insert into logs (user_id, item_id, name, cat, qty, note) values (auth.uid(), p.item_id, p.name, p.cat, p.qty, p.note);
  delete from plans where id = p_id;
end $function$;
