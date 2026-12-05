-- Ripristino del database da una copia (public.backups). Solo admin.
-- Prima di toccare i dati salva lo stato attuale come copia "pre-ripristino" (non cancellata dalla pulizia).
-- Sezioni: stock, bp, plans, photos, chat, eventi (eventi = events + event_rsvp + event_notices).
-- Account e membri non vengono toccati: sono legati al login e alle approvazioni.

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
    if sec not in ('stock','bp','plans','photos','chat','eventi') then
      raise exception 'sezione non valida: %', sec;
    end if;
  end loop;

  select payload into pl from public.backups where id = p_id;
  if pl is null then
    raise exception 'copia non trovata';
  end if;
  -- Controlla che la copia contenga tutte le sezioni richieste: altrimenti non cancella nulla.
  foreach sec in array p_sections loop
    if sec = 'eventi' then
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

  return res;
end;
$$;

revoke all on function public.restore_backup(bigint, text[]) from public, anon;
grant execute on function public.restore_backup(bigint, text[]) to authenticated;
