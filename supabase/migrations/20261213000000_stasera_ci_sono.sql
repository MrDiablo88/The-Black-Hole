-- 0.21.0: «Stasera ci sono». Solo aggiunte: nessun dato esistente viene modificato.
-- Una riga per membro, valida per la serata indicata in "day"; la volta dopo viene sovrascritta.
-- Dati di un giorno: fuori dal backup.
create table if not exists public.tonight (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  from_time text not null check (from_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  activity text not null check (activity in ('mining', 'hauling', 'craft', 'any')),
  created_at timestamptz not null default now()
);
alter table public.tonight enable row level security;
create policy "stasera leggi" on public.tonight for select to authenticated
  using ((select public.is_approved()));
create policy "stasera crea" on public.tonight for insert to authenticated
  with check ((select public.is_approved()) and user_id = (select auth.uid()));
create policy "stasera aggiorna" on public.tonight for update to authenticated
  using ((select public.is_approved()) and user_id = (select auth.uid()))
  with check ((select public.is_approved()) and user_id = (select auth.uid()));
create policy "stasera elimina" on public.tonight for delete to authenticated
  using ((select public.is_approved()) and user_id = (select auth.uid()));
revoke all on public.tonight from anon, authenticated;
grant select, insert, update, delete on public.tonight to authenticated;
