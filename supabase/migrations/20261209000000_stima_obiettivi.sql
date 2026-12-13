-- 0.18.0: «Stima contro gioco» (com'è venuto davvero un pezzo craftato) e obiettivi di craft della squadriglia.
-- Dati di servizio dei membri: lettura per i membri approvati, scrive solo chi li ha inseriti (un admin può eliminare).
create table if not exists public.craft_observations (
  id uuid default gen_random_uuid() not null primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product text not null check (char_length(product) between 1 and 120),
  spec text not null default '' check (char_length(spec) <= 60),
  est_q integer check (est_q between 0 and 1000),
  est_pips integer check (est_pips between -10 and 100),
  obs_q integer check (obs_q between 0 and 1000),
  obs_pips integer check (obs_pips between -10 and 100),
  obs_text text not null default '' check (char_length(obs_text) <= 300),
  lots text not null default '' check (char_length(lots) <= 400),
  game_ver text not null default '' check (char_length(game_ver) <= 40),
  created_at timestamptz not null default now()
);
create index if not exists craft_observations_product_idx on public.craft_observations using btree (product, created_at desc);
create index if not exists craft_observations_user_idx on public.craft_observations using btree (user_id);
alter table public.craft_observations enable row level security;
create policy "stime leggi" on public.craft_observations for select to authenticated
  using ((select public.is_approved()));
create policy "stime crea" on public.craft_observations for insert to authenticated
  with check ((select public.is_approved()) and user_id = (select auth.uid()));
create policy "stime elimina" on public.craft_observations for delete to authenticated
  using ((select public.is_approved()) and (user_id = (select auth.uid()) or (select public.is_admin())));
revoke all on public.craft_observations from anon;
grant select, insert, delete on public.craft_observations to authenticated;

create table if not exists public.craft_goals (
  id uuid default gen_random_uuid() not null primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product text not null check (char_length(product) between 1 and 120),
  spec text not null default '' check (char_length(spec) <= 60),
  created_at timestamptz not null default now(),
  unique (user_id, product, spec)
);
create index if not exists craft_goals_user_idx on public.craft_goals using btree (user_id);
alter table public.craft_goals enable row level security;
create policy "obiettivi leggi" on public.craft_goals for select to authenticated
  using ((select public.is_approved()));
create policy "obiettivi crea" on public.craft_goals for insert to authenticated
  with check ((select public.is_approved()) and user_id = (select auth.uid()));
create policy "obiettivi elimina" on public.craft_goals for delete to authenticated
  using ((select public.is_approved()) and (user_id = (select auth.uid()) or (select public.is_admin())));
revoke all on public.craft_goals from anon;
grant select, insert, delete on public.craft_goals to authenticated;
