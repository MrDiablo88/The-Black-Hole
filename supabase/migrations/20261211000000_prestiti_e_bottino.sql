-- 0.20.0: registro prestiti e divisione del bottino. Solo aggiunte: nessun dato esistente viene modificato.

-- ===== prestiti =====
-- Il prestatore segna quello che ha dato. Finché è aperto il materiale resta nel suo magazzino ma risulta impegnato;
-- «usato» lo scala dal suo magazzino, «restituito» chiude il prestito senza toccare le quantità.
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  lender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  borrower_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (char_length(item_id) <= 200),
  name text not null check (char_length(name) <= 200),
  cat text not null check (char_length(cat) <= 60),
  qty numeric not null check (qty > 0 and qty <= 100000),
  order_id uuid references public.craft_orders(id) on delete set null,
  note text not null default '' check (char_length(note) <= 200),
  status text not null default 'open' check (status in ('open', 'used', 'returned')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  check (lender_id <> borrower_id)
);
create index if not exists loans_lender_idx on public.loans (lender_id);
create index if not exists loans_borrower_idx on public.loans (borrower_id);
create index if not exists loans_order_idx on public.loans (order_id);
alter table public.loans enable row level security;
create policy "prestiti leggi" on public.loans for select to authenticated
  using ((select public.is_approved()));
create policy "prestiti crea" on public.loans for insert to authenticated
  with check ((select public.is_approved()) and lender_id = (select auth.uid()) and status = 'open' and closed_at is null);
create policy "prestiti annulla" on public.loans for delete to authenticated
  using ((select public.is_approved()) and lender_id = (select auth.uid()) and status = 'open');
revoke all on public.loans from anon, authenticated;
grant select, insert, delete on public.loans to authenticated;

-- chiude un prestito: solo chi l'ha dato o chi l'ha ricevuto
create or replace function public.loan_close(p_id uuid, p_outcome text)
returns void language plpgsql security definer set search_path = public as $$
declare l public.loans%rowtype;
begin
  if not public.is_approved() then raise exception 'Accesso non approvato'; end if;
  if p_outcome is null or p_outcome not in ('used', 'returned') then raise exception 'Esito non valido'; end if;
  select * into l from public.loans where id = p_id and status = 'open' for update;
  if not found then raise exception 'Prestito già chiuso o non trovato'; end if;
  if auth.uid() not in (l.lender_id, l.borrower_id) then raise exception 'Può chiuderlo solo chi ha dato o ricevuto il materiale'; end if;
  if p_outcome = 'used' then
    update public.stock set qty = greatest(qty - l.qty, 0), updated_at = now() where user_id = l.lender_id and item_id = l.item_id;
    delete from public.stock where user_id = l.lender_id and item_id = l.item_id and qty <= 0;
    insert into public.logs (user_id, item_id, name, cat, qty, note)
    values (l.lender_id, l.item_id, l.name, l.cat, l.qty,
      left('Prestito usato da ' || coalesce((select handle from public.members where id = l.borrower_id), 'un membro') || case when l.note <> '' then ' · ' || l.note else '' end, 200));
  end if;
  update public.loans set status = p_outcome, closed_at = now() where id = p_id;
end $$;
revoke all on function public.loan_close(uuid, text) from public, anon;
grant execute on function public.loan_close(uuid, text) to authenticated;

-- ===== divisione del bottino =====
create table if not exists public.hauls (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.haul_shares (
  id uuid primary key default gen_random_uuid(),
  haul_id uuid not null references public.hauls(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  name text not null,
  qty numeric not null check (qty > 0)
);
create index if not exists hauls_event_idx on public.hauls (event_id);
create index if not exists hauls_by_idx on public.hauls (created_by);
create index if not exists haul_shares_haul_idx on public.haul_shares (haul_id);
create index if not exists haul_shares_member_idx on public.haul_shares (member_id);
alter table public.hauls enable row level security;
alter table public.haul_shares enable row level security;
create policy "bottini leggi" on public.hauls for select to authenticated using ((select public.is_approved()));
create policy "quote leggi" on public.haul_shares for select to authenticated using ((select public.is_approved()));
revoke all on public.hauls, public.haul_shares from anon, authenticated;
grant select on public.hauls, public.haul_shares to authenticated; -- si scrive solo dalle funzioni qui sotto

-- Registra il bottino di un'uscita Mining e aggiunge le quote ai magazzini.
-- Può farlo chi ha creato l'evento, chi ha risposto «Parteciperò» o un admin. p_shares: [{member_id, item_id, qty}]
create or replace function public.haul_add(p_event uuid, p_shares jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare ev public.events%rowtype; h uuid; s record; v_name text;
begin
  if not public.is_approved() then raise exception 'Accesso non approvato'; end if;
  select * into ev from public.events where id = p_event and kind = 'mining' and starts_at <= now();
  if not found then raise exception 'Serve un evento Mining già iniziato'; end if;
  if not (ev.created_by = auth.uid() or public.is_admin()
    or exists (select 1 from public.event_rsvp where event_id = p_event and member_id = auth.uid() and status = 'yes')) then
    raise exception 'Il bottino lo divide chi ha organizzato o partecipato';
  end if;
  if p_shares is null or jsonb_typeof(p_shares) <> 'array' or jsonb_array_length(p_shares) not between 1 and 300 then
    raise exception 'Nessuna quota da aggiungere';
  end if;
  insert into public.hauls (event_id, title) values (p_event, left(ev.title, 120)) returning id into h;
  for s in select * from jsonb_to_recordset(p_shares) as x(member_id uuid, item_id text, qty numeric) loop
    if s.qty is null or not (s.qty > 0 and s.qty <= 100000) then raise exception 'Quantità non valida'; end if;
    if s.item_id is null or char_length(s.item_id) > 200 or s.item_id !~ '^m:[^|]+\|.+$' then raise exception 'Materiale non valido'; end if;
    if not exists (select 1 from public.members where id = s.member_id and approved) then raise exception 'Membro non valido'; end if;
    v_name := split_part(substr(s.item_id, 3), '|', 1) || ' · ' || split_part(s.item_id, '|', 2);
    insert into public.haul_shares (haul_id, member_id, item_id, name, qty) values (h, s.member_id, s.item_id, v_name, s.qty);
    insert into public.stock (user_id, item_id, name, cat, qty, updated_at) values (s.member_id, s.item_id, v_name, 'Materiali', s.qty, now())
    on conflict (user_id, item_id) do update set qty = public.stock.qty + excluded.qty, updated_at = now();
  end loop;
  return h;
end $$;
revoke all on function public.haul_add(uuid, jsonb) from public, anon;
grant execute on function public.haul_add(uuid, jsonb) to authenticated;

-- annulla una divisione sbagliata: toglie le quote dai magazzini (mai sotto zero)
create or replace function public.haul_undo(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare h public.hauls%rowtype; s record;
begin
  if not public.is_approved() then raise exception 'Accesso non approvato'; end if;
  select * into h from public.hauls where id = p_id for update;
  if not found then raise exception 'Bottino non trovato'; end if;
  if h.created_by <> auth.uid() and not public.is_admin() then raise exception 'Può annullarlo solo chi lo ha registrato o un admin'; end if;
  for s in select member_id, item_id, sum(qty) as qty from public.haul_shares where haul_id = p_id group by member_id, item_id loop
    update public.stock set qty = greatest(qty - s.qty, 0), updated_at = now() where user_id = s.member_id and item_id = s.item_id;
    delete from public.stock where user_id = s.member_id and item_id = s.item_id and qty <= 0;
  end loop;
  delete from public.hauls where id = p_id;
end $$;
revoke all on function public.haul_undo(uuid) from public, anon;
grant execute on function public.haul_undo(uuid) to authenticated;

-- il backup giornaliero include anche prestiti e bottini
create or replace function public.make_backup(p_label text default 'auto')
returns bigint language plpgsql security definer set search_path to 'public' as $function$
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
  delete from public.backups where label = 'auto' and created_at < now() - interval '30 days';
  return v_id;
end;
$function$;
revoke all on function public.make_backup(text) from public, anon, authenticated;
