-- Database snapshots and restore cover every table with lasting data.
-- Snapshot: adds craft_goals and craft_observations (until now never saved).
--   Still excluded on purpose: tonight and craft_reservations (one-day / temporary data),
--   ai_usage, news, news_sync_runs, hangar_backup_log (operational, rebuilt by themselves).
-- Restore: new sections 'prestiti' (loans), 'bottini' (hauls + haul_shares), 'log' (logs),
--   'obiettivi' (craft_goals), 'stime' (craft_observations). Older snapshots without a section skip it.
--   Rows of accounts deleted after the snapshot are skipped instead of aborting the whole restore.
--   Restoring events or orders alone no longer leaves hauls and loans unlinked.
-- Retention: automatic snapshots 5 days as now; "pre-ripristino" and manual ones 30 days
--   (the restore migration promised they are never purged, the 5-day cleanup deleted them too).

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
    'haul_shares', (select coalesce(jsonb_agg(q), '[]'::jsonb) from public.haul_shares q),
    'craft_goals', (select coalesce(jsonb_agg(g), '[]'::jsonb) from public.craft_goals g),
    'craft_observations', (select coalesce(jsonb_agg(o), '[]'::jsonb) from public.craft_observations o)
  );
  insert into public.backups (label, payload, size_bytes)
  values (p_label, v_payload, octet_length(v_payload::text))
  returning id into v_id;
  delete from public.backups
   where created_at < now() - case when label = 'auto' then interval '5 days' else interval '30 days' end;
  return v_id;
end;
$function$;
revoke all on function public.make_backup(text) from public, anon, authenticated;

create or replace function public.restore_backup(p_id bigint, p_sections text[])
returns jsonb language plpgsql security definer set search_path = public as $function$
declare
  pl jsonb;
  sec text;
  n int;
  safety_id bigint;
  res jsonb := '{}'::jsonb;
  s text[] := p_sections;
  -- sections added after the first snapshots, with the key they need in the payload
  opt constant jsonb := '{"ordini":"craft_orders","prestiti":"loans","bottini":"hauls","log":"logs","obiettivi":"craft_goals","stime":"craft_observations"}';
begin
  if not public.is_owner() then
    raise exception 'solo il proprietario può ripristinare';
  end if;
  if s is null or cardinality(s) = 0 then
    raise exception 'nessuna sezione selezionata';
  end if;
  foreach sec in array s loop
    if sec not in ('stock','bp','plans','photos','chat','eventi','ordini','prestiti','bottini','log','obiettivi','stime') then
      raise exception 'sezione non valida: %', sec;
    end if;
  end loop;

  select payload into pl from public.backups where id = p_id;
  if pl is null then
    raise exception 'copia non trovata';
  end if;
  -- Check the snapshot first, so nothing is deleted if a required section is missing.
  foreach sec in array p_sections loop
    if opt ? sec then
      if not pl ? (opt->>sec) then
        res := res || jsonb_build_object(opt->>sec, 'assenti nella copia');
        s := array_remove(s, sec);
      end if;
    elsif sec = 'eventi' then
      if pl->'events' is null or pl->'event_rsvp' is null or pl->'event_notices' is null then
        raise exception 'la copia non contiene la sezione eventi';
      end if;
    elsif pl->sec is null then
      raise exception 'la copia non contiene la sezione %', sec;
    end if;
  end loop;

  -- Safety net: current state saved before any change.
  safety_id := public.make_backup('pre-ripristino');
  res := res || jsonb_build_object('copia_di_sicurezza', safety_id);

  -- 1. Delete, children first.
  if 'bottini' = any(s) then delete from public.hauls; end if;             -- haul_shares follow (cascade)
  if 'prestiti' = any(s) then delete from public.loans; end if;
  if 'eventi' = any(s) then
    delete from public.event_notices;
    delete from public.event_rsvp;
    delete from public.events;                                               -- hauls kept: event_id becomes null, relinked below
  end if;
  if 'ordini' = any(s) then delete from public.craft_orders; end if;       -- reservations follow (temporary data); loans relinked below
  if 'stock' = any(s) then delete from public.stock; end if;
  if 'bp' = any(s) then delete from public.bp; end if;
  if 'plans' = any(s) then delete from public.plans; end if;
  if 'photos' = any(s) then delete from public.photos; end if;
  if 'chat' = any(s) then delete from public.chat; end if;
  if 'log' = any(s) then delete from public.logs; end if;
  if 'obiettivi' = any(s) then delete from public.craft_goals; end if;
  if 'stime' = any(s) then delete from public.craft_observations; end if;

  -- 2. Reinsert, parents first. Rows of accounts that no longer exist are skipped.
  if 'eventi' = any(s) then
    insert into public.events select x.* from jsonb_populate_recordset(null::public.events, pl->'events') x
     where exists (select 1 from public.members m where m.id = x.created_by);
    get diagnostics n = row_count; res := res || jsonb_build_object('events', n);
    insert into public.event_rsvp select x.* from jsonb_populate_recordset(null::public.event_rsvp, pl->'event_rsvp') x
     where exists (select 1 from public.events e where e.id = x.event_id)
       and exists (select 1 from public.members m where m.id = x.member_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('event_rsvp', n);
    insert into public.event_notices select x.* from jsonb_populate_recordset(null::public.event_notices, pl->'event_notices') x
     where exists (select 1 from public.events e where e.id = x.event_id)
       and exists (select 1 from public.members m where m.id = x.member_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('event_notices', n);
    if not ('bottini' = any(s)) and pl ? 'hauls' then
      update public.hauls h set event_id = x.event_id
        from jsonb_populate_recordset(null::public.hauls, pl->'hauls') x
       where h.id = x.id and h.event_id is null
         and exists (select 1 from public.events e where e.id = x.event_id);
    end if;
  end if;

  if 'ordini' = any(s) then
    insert into public.craft_orders select x.* from jsonb_populate_recordset(null::public.craft_orders, pl->'craft_orders') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('craft_orders', n);
    if not ('prestiti' = any(s)) and pl ? 'loans' then
      update public.loans l set order_id = x.order_id
        from jsonb_populate_recordset(null::public.loans, pl->'loans') x
       where l.id = x.id and l.order_id is null
         and exists (select 1 from public.craft_orders o where o.id = x.order_id);
    end if;
  end if;

  if 'prestiti' = any(s) then
    insert into public.loans (id, lender_id, borrower_id, item_id, name, cat, qty, order_id, note, status, created_at, closed_at)
    select x.id, x.lender_id, x.borrower_id, x.item_id, x.name, x.cat, x.qty,
           case when exists (select 1 from public.craft_orders o where o.id = x.order_id) then x.order_id end,
           x.note, x.status, x.created_at, x.closed_at
      from jsonb_populate_recordset(null::public.loans, pl->'loans') x
     where exists (select 1 from auth.users u where u.id = x.lender_id)
       and exists (select 1 from auth.users u where u.id = x.borrower_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('loans', n);
  end if;

  if 'bottini' = any(s) then
    insert into public.hauls (id, event_id, title, created_by, created_at)
    select x.id, case when exists (select 1 from public.events e where e.id = x.event_id) then x.event_id end,
           x.title, x.created_by, x.created_at
      from jsonb_populate_recordset(null::public.hauls, pl->'hauls') x
     where exists (select 1 from auth.users u where u.id = x.created_by);
    get diagnostics n = row_count; res := res || jsonb_build_object('hauls', n);
    insert into public.haul_shares
    select x.* from jsonb_populate_recordset(null::public.haul_shares, coalesce(pl->'haul_shares', '[]'::jsonb)) x
     where exists (select 1 from public.hauls h where h.id = x.haul_id)
       and exists (select 1 from auth.users u where u.id = x.member_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('haul_shares', n);
  end if;

  if 'stock' = any(s) then
    insert into public.stock select x.* from jsonb_populate_recordset(null::public.stock, pl->'stock') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('stock', n);
  end if;
  if 'bp' = any(s) then
    insert into public.bp select x.* from jsonb_populate_recordset(null::public.bp, pl->'bp') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('bp', n);
  end if;
  if 'plans' = any(s) then
    insert into public.plans select x.* from jsonb_populate_recordset(null::public.plans, pl->'plans') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('plans', n);
  end if;
  if 'photos' = any(s) then
    insert into public.photos select x.* from jsonb_populate_recordset(null::public.photos, pl->'photos') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('photos', n);
  end if;
  if 'chat' = any(s) then
    insert into public.chat overriding system value
    select x.* from jsonb_populate_recordset(null::public.chat, pl->'chat') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('chat', n);
    perform setval(pg_get_serial_sequence('public.chat', 'id'), greatest((select coalesce(max(id), 0) from public.chat), 1));
  end if;
  if 'log' = any(s) then
    insert into public.logs select x.* from jsonb_populate_recordset(null::public.logs, pl->'logs') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('logs', n);
  end if;
  if 'obiettivi' = any(s) then
    insert into public.craft_goals select x.* from jsonb_populate_recordset(null::public.craft_goals, pl->'craft_goals') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('craft_goals', n);
  end if;
  if 'stime' = any(s) then
    insert into public.craft_observations select x.* from jsonb_populate_recordset(null::public.craft_observations, pl->'craft_observations') x
     where exists (select 1 from auth.users u where u.id = x.user_id);
    get diagnostics n = row_count; res := res || jsonb_build_object('craft_observations', n);
  end if;

  return res;
end;
$function$;
revoke all on function public.restore_backup(bigint, text[]) from public, anon;
grant execute on function public.restore_backup(bigint, text[]) to authenticated;
