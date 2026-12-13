-- 0.22.0 · Ruolo «proprietario» (owner) e poteri degli admin
-- Da incollare nell'editor SQL di Supabase (progetto kvhfeeqgsifuajhnaotm) e avviare una volta sola.
--
-- Proprietario: un solo account, l'unico che può
--   · nominare e togliere gli admin
--   · revocare l'approvazione o eliminare un admin, eliminare un membro già approvato
--   · vedere i backup e ripristinare database e file del magazzino
-- Nessuno, dal sito, può togliere al proprietario ruolo, approvazione o account.
-- Il ruolo di proprietario si assegna solo da qui (editor SQL), mai dal sito.
-- Admin: tutto come prima tranne quanto sopra, e in più modificano il magazzino di tutti.

begin;

-- 1) nuovo ruolo ammesso, al massimo un proprietario
alter table public.members drop constraint if exists members_role_check;
alter table public.members add constraint members_role_check check (role = any (array['member','admin','owner']));
create unique index if not exists members_un_solo_proprietario on public.members ((true)) where role = 'owner';

-- 2) funzioni di ruolo: il proprietario ha anche tutti i poteri da admin
create or replace function public.is_admin()
 returns boolean language sql stable security definer set search_path to 'public'
as $f$ select exists (select 1 from members where id = auth.uid() and approved and role in ('admin','owner')) $f$;

create or replace function public.is_owner()
 returns boolean language sql stable security definer set search_path to 'public'
as $f$ select exists (select 1 from members where id = auth.uid() and approved and role = 'owner') $f$;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated, service_role;

-- 3) protezione dei membri, controllata a ogni modifica fatta dal sito.
--    Dall'editor SQL (nessun utente collegato) resta tutto permesso, per le emergenze.
create or replace function public.members_guard()
 returns trigger language plpgsql security definer set search_path to 'public'
as $f$
declare own boolean;
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  own := public.is_owner();
  if tg_op = 'DELETE' then
    if old.role = 'owner' then raise exception 'L''account del proprietario non si può eliminare'; end if;
    if not own and (old.role = 'admin' or old.approved) then
      raise exception 'Solo il proprietario può eliminare un membro già approvato o un admin'; end if;
    return old;
  end if;
  if new.role = 'owner' and old.role <> 'owner' then
    raise exception 'Il ruolo di proprietario non si assegna dal sito'; end if;
  if old.role = 'owner' and (new.role <> 'owner' or not new.approved or new.id <> old.id) then
    raise exception 'Il proprietario non può perdere ruolo o approvazione'; end if;
  if new.role <> old.role and not own then
    raise exception 'Solo il proprietario può nominare o togliere gli admin'; end if;
  if new.approved <> old.approved and old.role = 'admin' and not own then
    raise exception 'Solo il proprietario può revocare l''approvazione a un admin'; end if;
  return new;
end $f$;
revoke execute on function public.members_guard() from public, anon, authenticated;

drop trigger if exists members_guard on public.members;
create trigger members_guard before update or delete on public.members
  for each row execute function public.members_guard();

-- 4) backup e ripristini: solo il proprietario
drop policy if exists backups_admin_select on public.backups;
drop policy if exists backups_owner_select on public.backups;
create policy backups_owner_select on public.backups for select to authenticated using ((select public.is_owner()));
drop policy if exists hbl_admin_select on public.hangar_backup_log;
drop policy if exists hbl_owner_select on public.hangar_backup_log;
create policy hbl_owner_select on public.hangar_backup_log for select to authenticated using ((select public.is_owner()));

do $d$
declare f oid; src text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'restore_backup' loop
    src := pg_get_functiondef(f);
    if position('public.is_owner()' in src) > 0 then continue; end if;
    if position('if not public.is_admin() then' in src) = 0 then
      raise exception 'restore_backup: controllo admin non trovato, migrazione da rivedere'; end if;
    src := replace(src, 'if not public.is_admin() then', 'if not public.is_owner() then');
    src := replace(src, 'solo gli admin possono ripristinare', 'solo il proprietario può ripristinare');
    execute src;
  end loop;
end $d$;

-- 5) gli admin modificano il magazzino di tutti (oltre al proprio, come già prima)
drop policy if exists "admin modificano magazzino - insert" on public.stock;
create policy "admin modificano magazzino - insert" on public.stock for insert to authenticated
  with check ((select public.is_admin()) and exists (select 1 from public.members m where m.id = user_id and m.approved));
drop policy if exists "admin modificano magazzino - update" on public.stock;
create policy "admin modificano magazzino - update" on public.stock for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin modificano magazzino - delete" on public.stock;
create policy "admin modificano magazzino - delete" on public.stock for delete to authenticated
  using ((select public.is_admin()));

-- 6) il proprietario: Raffaele (EreticoDiablo)
update public.members set role = 'owner', approved = true
 where id = '6e267a7a-72df-4f27-9609-3689ef73b178' and handle = 'EreticoDiablo';
do $d$ begin
  if (select count(*) from public.members where role = 'owner') <> 1 then
    raise exception 'Proprietario non impostato: controlla id e nome'; end if;
end $d$;

commit;

-- Verifica: deve mostrare EreticoDiablo con role = owner
select handle, role, approved from public.members where role <> 'member' order by role desc;
