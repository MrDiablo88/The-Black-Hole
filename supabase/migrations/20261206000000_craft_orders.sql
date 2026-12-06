-- Ordini di crafting di gruppo (0.15.0): un membro pubblica cosa vuole craftare, il sito propone i lotti migliori
-- tra i magazzini dei membri. Lettura per i membri approvati; scrive solo l'autore (o un admin per chiudere/eliminare).
create table if not exists public.craft_orders (
  id uuid default gen_random_uuid() not null primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product text not null check (char_length(product) between 1 and 120),
  spec text not null default '' check (char_length(spec) <= 60),
  qty integer not null check (qty between 1 and 50),
  note text not null default '' check (char_length(note) <= 200),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists craft_orders_created_idx on public.craft_orders using btree (created_at desc);
create index if not exists craft_orders_user_idx on public.craft_orders using btree (user_id);
alter table public.craft_orders enable row level security;
create policy "ordini leggi" on public.craft_orders for select to authenticated
  using (is_approved());
create policy "ordini crea" on public.craft_orders for insert to authenticated
  with check (is_approved() and user_id = (select auth.uid()));
create policy "ordini modifica" on public.craft_orders for update to authenticated
  using (is_approved() and (user_id = (select auth.uid()) or is_admin()))
  with check (is_approved() and (user_id = (select auth.uid()) or is_admin()));
create policy "ordini elimina" on public.craft_orders for delete to authenticated
  using (is_approved() and (user_id = (select auth.uid()) or is_admin()));
grant select, insert, update, delete on public.craft_orders to authenticated;

-- Il backup giornaliero include gli ordini; il ripristino ha la sezione 'ordini'
-- (una copia fatta prima di questa versione non la contiene: la sezione viene saltata senza errori).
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
    'craft_orders', (select coalesce(jsonb_agg(o), '[]'::jsonb) from public.craft_orders o)
  );
  insert into public.backups (label, payload, size_bytes)
  values (p_label, v_payload, octet_length(v_payload::text))
  returning id into v_id;

  -- conserva 30 giorni di backup automatici
  delete from public.backups
  where label = 'auto' and created_at < now() - interval '30 days';

  return v_id;
end;
$function$;

create or replace function public.restore_backup(p_id bigint, p_sections text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pl jsonb;
  sec text;
  n int;
  safety_id bigint;
  res jsonb := '{}'::jsonb;
begin
  if not public.is_admin() then
    raise exception 'solo gli admin possono ripristinare';
  end if;
  if p_sections is null or cardinality(p_sections) = 0 then
    raise exception 'nessuna sezione selezionata';
  end if;
  foreach sec in array p_sections loop
    if sec not in ('stock','bp','plans','photos','chat','eventi','ordini') then
      raise exception 'sezione non valida: %', sec;
    end if;
  end loop;

  select payload into pl from public.backups where id = p_id;
  if pl is null then
    raise exception 'copia non trovata';
  end if;
  -- Controlla che la copia contenga tutte le sezioni richieste: altrimenti non cancella nulla.
  foreach sec in array p_sections loop
    if sec = 'ordini' then
      null; -- le copie precedenti alla 0.15.0 non hanno gli ordini: sezione saltata più sotto
    elsif sec = 'eventi' then
      if pl->'events' is null or pl->'event_rsvp' is null or pl->'event_notices' is null then
        raise exception 'la copia non contiene la sezione eventi';
      end if;
    elsif pl->sec is null then
      raise exception 'la copia non contiene la sezione %', sec;
    end if;
  end loop;

  -- Rete di sicurezza: stato attuale salvato prima di qualsiasi modifica.
  safety_id := public.make_backup('pre-ripristino');
  res := res || jsonb_build_object('copia_di_sicurezza', safety_id);

  -- Cancella prima i figli, poi i padri.
  if 'eventi' = any(p_sections) then
    delete from public.event_notices;
    delete from public.event_rsvp;
    delete from public.events;
  end if;
  if 'stock' = any(p_sections) then delete from public.stock; end if;
  if 'bp' = any(p_sections) then delete from public.bp; end if;
  if 'plans' = any(p_sections) then delete from public.plans; end if;
  if 'photos' = any(p_sections) then delete from public.photos; end if;
  if 'chat' = any(p_sections) then delete from public.chat; end if;
  if 'ordini' = any(p_sections) and pl->'craft_orders' is not null then delete from public.craft_orders; end if;

  -- Reinserisce dalla copia.
  if 'eventi' = any(p_sections) then
    insert into public.events select * from jsonb_populate_recordset(null::public.events, pl->'events');
    get diagnostics n = row_count; res := res || jsonb_build_object('events', n);
    insert into public.event_rsvp select * from jsonb_populate_recordset(null::public.event_rsvp, pl->'event_rsvp');
    get diagnostics n = row_count; res := res || jsonb_build_object('event_rsvp', n);
    insert into public.event_notices select * from jsonb_populate_recordset(null::public.event_notices, pl->'event_notices');
    get diagnostics n = row_count; res := res || jsonb_build_object('event_notices', n);
  end if;
  if 'stock' = any(p_sections) then
    insert into public.stock select * from jsonb_populate_recordset(null::public.stock, pl->'stock');
    get diagnostics n = row_count; res := res || jsonb_build_object('stock', n);
  end if;
  if 'bp' = any(p_sections) then
    insert into public.bp select * from jsonb_populate_recordset(null::public.bp, pl->'bp');
    get diagnostics n = row_count; res := res || jsonb_build_object('bp', n);
  end if;
  if 'plans' = any(p_sections) then
    insert into public.plans select * from jsonb_populate_recordset(null::public.plans, pl->'plans');
    get diagnostics n = row_count; res := res || jsonb_build_object('plans', n);
  end if;
  if 'photos' = any(p_sections) then
    insert into public.photos select * from jsonb_populate_recordset(null::public.photos, pl->'photos');
    get diagnostics n = row_count; res := res || jsonb_build_object('photos', n);
  end if;
  if 'chat' = any(p_sections) then
    insert into public.chat overriding system value select * from jsonb_populate_recordset(null::public.chat, pl->'chat');
    get diagnostics n = row_count; res := res || jsonb_build_object('chat', n);
    -- La sequenza dell'id riparte dal massimo ripristinato, così i nuovi messaggi non collidono.
    perform setval(pg_get_serial_sequence('public.chat', 'id'), greatest((select coalesce(max(id), 0) from public.chat), 1));
  end if;

  if 'ordini' = any(p_sections) then
    if pl->'craft_orders' is null then
      res := res || jsonb_build_object('craft_orders', 'assenti nella copia');
    else
      insert into public.craft_orders select * from jsonb_populate_recordset(null::public.craft_orders, pl->'craft_orders');
      get diagnostics n = row_count; res := res || jsonb_build_object('craft_orders', n);
    end if;
  end if;

  return res;
end;
$$;

revoke all on function public.restore_backup(bigint, text[]) from public, anon;
grant execute on function public.restore_backup(bigint, text[]) to authenticated;
