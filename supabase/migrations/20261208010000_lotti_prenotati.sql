-- Lotti prenotati per gli ordini di gruppo (0.17.0): chi accetta di fornire materiale prenota un proprio lotto.
-- Finché l'ordine è aperto e la prenotazione non è scaduta (7 giorni), il sito non lo conta per gli altri.
-- Dati temporanei: non entrano nel backup giornaliero (si cancellano con l'ordine).
create table if not exists public.craft_reservations (
  id uuid default gen_random_uuid() not null primary key,
  order_id uuid not null references public.craft_orders(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id text not null check (char_length(item_id) between 3 and 200 and item_id like 'm:%'),
  qty numeric not null check (qty > 0 and qty <= 1000000),
  expires_at timestamptz not null default (now() + interval '7 days') check (expires_at <= now() + interval '8 days'),
  created_at timestamptz not null default now(),
  unique (order_id, user_id, item_id)
);
create index if not exists craft_reservations_user_idx on public.craft_reservations using btree (user_id);
alter table public.craft_reservations enable row level security;
create policy "prenotazioni leggi" on public.craft_reservations for select to authenticated
  using ((select public.is_approved()));
create policy "prenotazioni crea" on public.craft_reservations for insert to authenticated
  with check ((select public.is_approved()) and user_id = (select auth.uid())
    and exists (select 1 from public.craft_orders o where o.id = order_id and o.status = 'open'));
create policy "prenotazioni modifica" on public.craft_reservations for update to authenticated
  using ((select public.is_approved()) and user_id = (select auth.uid()))
  with check ((select public.is_approved()) and user_id = (select auth.uid()));
-- può liberare il lotto chi l'ha prenotato, l'autore dell'ordine o un admin
create policy "prenotazioni elimina" on public.craft_reservations for delete to authenticated
  using ((select public.is_approved()) and (user_id = (select auth.uid()) or (select public.is_admin())
    or exists (select 1 from public.craft_orders o where o.id = order_id and o.user_id = (select auth.uid()))));
revoke all on public.craft_reservations from anon;
grant select, insert, update, delete on public.craft_reservations to authenticated;
