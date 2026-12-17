-- The Black Hole: full Supabase database schema (project kvhfeeqgsifuajhnaotm)
-- Generated on 2026-12-16 from the live database catalog, to rebuild the project from scratch.
-- Order: extensions, tables, constraints, indexes, functions, triggers, RLS and policies, grants,
-- storage buckets, realtime, cron jobs.
-- Before running it on a new project: enable Discord login (Authentication > Providers) and replace
-- kvhfeeqgsifuajhnaotm.supabase.co in the cron jobs with the address of the new project.
-- The owner role is assigned by hand (see migration 20261213010000_owner_role.sql).

-- Extensions
create extension if not exists "pg_stat_statements";
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";
create extension if not exists "supabase_vault";
create extension if not exists "pg_net";
create extension if not exists "pg_cron";

-- Tables
create table if not exists public.ai_usage (
  user_id uuid not null,
  day date default CURRENT_DATE not null,
  calls integer default 0 not null
);
create table if not exists public.backups (
  id bigserial not null,
  created_at timestamp with time zone default now() not null,
  label text default 'auto'::text not null,
  payload jsonb not null,
  size_bytes integer default 0 not null
);
create table if not exists public.bp (
  user_id uuid not null,
  bp_id text not null
);
create table if not exists public.chat (
  id bigint generated always as identity not null,
  user_id uuid not null,
  body text not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.craft_goals (
  id uuid default gen_random_uuid() not null,
  user_id uuid default auth.uid() not null,
  product text not null,
  spec text default ''::text not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.craft_observations (
  id uuid default gen_random_uuid() not null,
  user_id uuid default auth.uid() not null,
  product text not null,
  spec text default ''::text not null,
  est_q integer,
  est_pips integer,
  obs_q integer,
  obs_pips integer,
  obs_text text default ''::text not null,
  lots text default ''::text not null,
  game_ver text default ''::text not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.craft_orders (
  id uuid default gen_random_uuid() not null,
  user_id uuid default auth.uid() not null,
  product text not null,
  spec text default ''::text not null,
  qty integer not null,
  note text default ''::text not null,
  status text default 'open'::text not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.craft_reservations (
  id uuid default gen_random_uuid() not null,
  order_id uuid not null,
  user_id uuid default auth.uid() not null,
  item_id text not null,
  qty numeric not null,
  expires_at timestamp with time zone default (now() + '7 days'::interval) not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.event_notices (
  event_id uuid not null,
  member_id uuid not null,
  channel text not null,
  kind text not null,
  sent_at timestamp with time zone default now() not null
);
create table if not exists public.event_rsvp (
  event_id uuid not null,
  member_id uuid not null,
  status text default 'yes'::text not null,
  ship text,
  role text,
  role_at timestamp with time zone
);
create table if not exists public.events (
  id uuid default gen_random_uuid() not null,
  kind text not null,
  title text not null,
  description text,
  location text,
  starts_at timestamp with time zone not null,
  created_by uuid default auth.uid() not null,
  created_at timestamp with time zone default now() not null,
  seats jsonb
);
create table if not exists public.hangar_backup_log (
  id bigserial not null,
  name text not null,
  etag text not null,
  path text not null,
  size_bytes bigint,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.haul_shares (
  id uuid default gen_random_uuid() not null,
  haul_id uuid not null,
  member_id uuid not null,
  item_id text not null,
  name text not null,
  qty numeric not null
);
create table if not exists public.hauls (
  id uuid default gen_random_uuid() not null,
  event_id uuid,
  title text not null,
  created_by uuid default auth.uid() not null,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.loans (
  id uuid default gen_random_uuid() not null,
  lender_id uuid default auth.uid() not null,
  borrower_id uuid not null,
  item_id text not null,
  name text not null,
  cat text not null,
  qty numeric not null,
  order_id uuid,
  note text default ''::text not null,
  status text default 'open'::text not null,
  created_at timestamp with time zone default now() not null,
  closed_at timestamp with time zone
);
create table if not exists public.logs (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  item_id text not null,
  name text not null,
  cat text not null,
  qty numeric not null,
  note text default ''::text,
  created_at timestamp with time zone default now()
);
create table if not exists public.members (
  id uuid not null,
  handle text not null,
  approved boolean default false not null,
  role text default 'member'::text not null,
  created_at timestamp with time zone default now(),
  avatar text,
  spec text,
  ship text,
  bio text,
  fleet text[] default '{}'::text[] not null,
  hangar text,
  notify_discord boolean default true not null,
  notify_email boolean default true not null
);
create table if not exists public.news (
  id bigint generated always as identity not null,
  rsi_id bigint not null,
  channel text not null,
  title text not null,
  excerpt text,
  url text not null,
  published_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.news_sync_runs (
  id bigint generated always as identity not null,
  ran_at timestamp with time zone default now() not null,
  found integer default 0 not null,
  inserted integer default 0 not null,
  note text
);
create table if not exists public.order_notices (
  order_id uuid not null,
  event text not null,
  sent_at timestamp with time zone default now() not null
);
create table if not exists public.photos (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  path text not null,
  caption text,
  created_at timestamp with time zone default now() not null
);
create table if not exists public.plans (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  item_id text not null,
  name text not null,
  cat text not null,
  qty numeric not null,
  note text default ''::text,
  created_at timestamp with time zone default now()
);
create table if not exists public.stock (
  user_id uuid not null,
  item_id text not null,
  name text not null,
  cat text not null,
  qty numeric not null,
  updated_at timestamp with time zone default now()
);
create table if not exists public.tonight (
  user_id uuid default auth.uid() not null,
  day date not null,
  from_time text not null,
  activity text not null,
  created_at timestamp with time zone default now() not null
);

-- Constraints (primary keys before foreign keys)
alter table public.ai_usage add constraint ai_usage_pkey PRIMARY KEY (user_id, day);
alter table public.backups add constraint backups_pkey PRIMARY KEY (id);
alter table public.bp add constraint bp_pkey PRIMARY KEY (user_id, bp_id);
alter table public.chat add constraint chat_pkey PRIMARY KEY (id);
alter table public.chat add constraint chat_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 500)));
alter table public.craft_goals add constraint craft_goals_pkey PRIMARY KEY (id);
alter table public.craft_goals add constraint craft_goals_product_check CHECK (((char_length(product) >= 1) AND (char_length(product) <= 120)));
alter table public.craft_goals add constraint craft_goals_spec_check CHECK ((char_length(spec) <= 60));
alter table public.craft_goals add constraint craft_goals_user_id_product_spec_key UNIQUE (user_id, product, spec);
alter table public.craft_observations add constraint craft_observations_pkey PRIMARY KEY (id);
alter table public.craft_observations add constraint craft_observations_est_pips_check CHECK (((est_pips >= '-10'::integer) AND (est_pips <= 100)));
alter table public.craft_observations add constraint craft_observations_est_q_check CHECK (((est_q >= 0) AND (est_q <= 1000)));
alter table public.craft_observations add constraint craft_observations_game_ver_check CHECK ((char_length(game_ver) <= 40));
alter table public.craft_observations add constraint craft_observations_lots_check CHECK ((char_length(lots) <= 400));
alter table public.craft_observations add constraint craft_observations_obs_pips_check CHECK (((obs_pips >= '-10'::integer) AND (obs_pips <= 100)));
alter table public.craft_observations add constraint craft_observations_obs_q_check CHECK (((obs_q >= 0) AND (obs_q <= 1000)));
alter table public.craft_observations add constraint craft_observations_obs_text_check CHECK ((char_length(obs_text) <= 300));
alter table public.craft_observations add constraint craft_observations_product_check CHECK (((char_length(product) >= 1) AND (char_length(product) <= 120)));
alter table public.craft_observations add constraint craft_observations_spec_check CHECK ((char_length(spec) <= 60));
alter table public.craft_orders add constraint craft_orders_pkey PRIMARY KEY (id);
alter table public.craft_orders add constraint craft_orders_note_check CHECK ((char_length(note) <= 200));
alter table public.craft_orders add constraint craft_orders_product_check CHECK (((char_length(product) >= 1) AND (char_length(product) <= 120)));
alter table public.craft_orders add constraint craft_orders_qty_check CHECK (((qty >= 1) AND (qty <= 50)));
alter table public.craft_orders add constraint craft_orders_spec_check CHECK ((char_length(spec) <= 60));
alter table public.craft_orders add constraint craft_orders_status_check CHECK ((status = ANY (ARRAY['open'::text, 'done'::text])));
alter table public.craft_reservations add constraint craft_reservations_pkey PRIMARY KEY (id);
alter table public.craft_reservations add constraint craft_reservations_expires_at_check CHECK ((expires_at <= (now() + '8 days'::interval)));
alter table public.craft_reservations add constraint craft_reservations_item_id_check CHECK ((((char_length(item_id) >= 3) AND (char_length(item_id) <= 200)) AND (item_id ~~ 'm:%'::text)));
alter table public.craft_reservations add constraint craft_reservations_order_id_user_id_item_id_key UNIQUE (order_id, user_id, item_id);
alter table public.craft_reservations add constraint craft_reservations_qty_check CHECK (((qty > (0)::numeric) AND (qty <= (1000000)::numeric)));
alter table public.event_notices add constraint event_notices_pkey PRIMARY KEY (event_id, member_id, channel, kind);
alter table public.event_notices add constraint event_notices_channel_check CHECK ((channel = ANY (ARRAY['discord'::text, 'email'::text])));
alter table public.event_notices add constraint event_notices_kind_check CHECK ((kind = ANY (ARRAY['reminder24h'::text, 'reminder1h'::text])));
alter table public.event_rsvp add constraint event_rsvp_pkey PRIMARY KEY (event_id, member_id);
alter table public.event_rsvp add constraint event_rsvp_role_check CHECK ((role = ANY (ARRAY['Mining'::text, 'Scorta'::text, 'Trasporto'::text, 'Raffineria'::text])));
alter table public.event_rsvp add constraint event_rsvp_ship_check CHECK ((char_length(ship) <= 80));
alter table public.event_rsvp add constraint event_rsvp_status_check CHECK ((status = ANY (ARRAY['yes'::text, 'no'::text, 'maybe'::text])));
alter table public.events add constraint events_pkey PRIMARY KEY (id);
alter table public.events add constraint events_description_check CHECK ((char_length(description) <= 2000));
alter table public.events add constraint events_kind_check CHECK ((kind = ANY (ARRAY['mining'::text, 'hauling'::text])));
alter table public.events add constraint events_location_check CHECK ((char_length(location) <= 200));
alter table public.events add constraint events_seats_check CHECK (((seats IS NULL) OR ((jsonb_typeof(seats) = 'object'::text) AND (char_length((seats)::text) <= 200))));
alter table public.events add constraint events_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 120)));
alter table public.hangar_backup_log add constraint hangar_backup_log_pkey PRIMARY KEY (id);
alter table public.hangar_backup_log add constraint hangar_backup_log_name_etag_key UNIQUE (name, etag);
alter table public.haul_shares add constraint haul_shares_pkey PRIMARY KEY (id);
alter table public.haul_shares add constraint haul_shares_qty_check CHECK ((qty > (0)::numeric));
alter table public.hauls add constraint hauls_pkey PRIMARY KEY (id);
alter table public.hauls add constraint hauls_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 120)));
alter table public.loans add constraint loans_pkey PRIMARY KEY (id);
alter table public.loans add constraint loans_cat_check CHECK ((char_length(cat) <= 60));
alter table public.loans add constraint loans_check CHECK ((lender_id <> borrower_id));
alter table public.loans add constraint loans_item_id_check CHECK ((char_length(item_id) <= 200));
alter table public.loans add constraint loans_name_check CHECK ((char_length(name) <= 200));
alter table public.loans add constraint loans_note_check CHECK ((char_length(note) <= 200));
alter table public.loans add constraint loans_qty_check CHECK (((qty > (0)::numeric) AND (qty <= (100000)::numeric)));
alter table public.loans add constraint loans_status_check CHECK ((status = ANY (ARRAY['open'::text, 'used'::text, 'returned'::text])));
alter table public.logs add constraint logs_pkey PRIMARY KEY (id);
alter table public.members add constraint members_pkey PRIMARY KEY (id);
alter table public.members add constraint members_avatar_check CHECK (((avatar IS NULL) OR (char_length(avatar) < 60000)));
alter table public.members add constraint members_bio_check CHECK (((bio IS NULL) OR (char_length(bio) <= 280)));
alter table public.members add constraint members_handle_len CHECK (((handle IS NOT NULL) AND ((char_length(TRIM(BOTH FROM handle)) >= 1) AND (char_length(TRIM(BOTH FROM handle)) <= 30))));
alter table public.members add constraint members_hangar_check CHECK (((hangar IS NULL) OR (hangar ~ '^https://[^[:space:]]{3,190}$'::text)));
alter table public.members add constraint members_role_check CHECK ((role = ANY (ARRAY['member'::text, 'admin'::text, 'owner'::text])));
alter table public.members add constraint members_ship_check CHECK (((ship IS NULL) OR (char_length(ship) <= 80)));
alter table public.members add constraint members_spec_check CHECK (((spec IS NULL) OR (char_length(spec) <= 160)));
alter table public.news add constraint news_pkey PRIMARY KEY (id);
alter table public.news add constraint news_channel_check CHECK ((char_length(channel) <= 40));
alter table public.news add constraint news_excerpt_check CHECK (((excerpt IS NULL) OR (char_length(excerpt) <= 400)));
alter table public.news add constraint news_rsi_id_key UNIQUE (rsi_id);
alter table public.news add constraint news_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 200)));
alter table public.news add constraint news_url_check CHECK (((url ~~ 'https://robertsspaceindustries.com/%'::text) AND (char_length(url) <= 300)));
alter table public.news_sync_runs add constraint news_sync_runs_pkey PRIMARY KEY (id);
alter table public.order_notices add constraint order_notices_pkey PRIMARY KEY (order_id, event);
alter table public.order_notices add constraint order_notices_event_check CHECK ((event = ANY (ARRAY['new'::text, 'done'::text])));
alter table public.photos add constraint photos_pkey PRIMARY KEY (id);
alter table public.photos add constraint photos_caption_check CHECK (((caption IS NULL) OR (char_length(caption) <= 120)));
alter table public.plans add constraint plans_pkey PRIMARY KEY (id);
alter table public.plans add constraint plans_qty_check CHECK ((qty > (0)::numeric));
alter table public.stock add constraint stock_pkey PRIMARY KEY (user_id, item_id);
alter table public.stock add constraint stock_qty_check CHECK ((qty >= (0)::numeric));
alter table public.tonight add constraint tonight_pkey PRIMARY KEY (user_id);
alter table public.tonight add constraint tonight_activity_check CHECK ((activity = ANY (ARRAY['mining'::text, 'hauling'::text, 'craft'::text, 'any'::text])));
alter table public.tonight add constraint tonight_from_time_check CHECK ((from_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'::text));
alter table public.ai_usage add constraint ai_usage_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.bp add constraint bp_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.chat add constraint chat_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.craft_goals add constraint craft_goals_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.craft_observations add constraint craft_observations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.craft_orders add constraint craft_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.craft_reservations add constraint craft_reservations_order_id_fkey FOREIGN KEY (order_id) REFERENCES craft_orders(id) ON DELETE CASCADE;
alter table public.craft_reservations add constraint craft_reservations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.event_notices add constraint event_notices_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
alter table public.event_notices add constraint event_notices_member_id_fkey FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE;
alter table public.event_rsvp add constraint event_rsvp_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
alter table public.event_rsvp add constraint event_rsvp_member_id_fkey FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE;
alter table public.events add constraint events_created_by_fkey FOREIGN KEY (created_by) REFERENCES members(id) ON DELETE CASCADE;
alter table public.haul_shares add constraint haul_shares_haul_id_fkey FOREIGN KEY (haul_id) REFERENCES hauls(id) ON DELETE CASCADE;
alter table public.haul_shares add constraint haul_shares_member_id_fkey FOREIGN KEY (member_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hauls add constraint hauls_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.hauls add constraint hauls_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL;
alter table public.loans add constraint loans_borrower_id_fkey FOREIGN KEY (borrower_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.loans add constraint loans_lender_id_fkey FOREIGN KEY (lender_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.loans add constraint loans_order_id_fkey FOREIGN KEY (order_id) REFERENCES craft_orders(id) ON DELETE SET NULL;
alter table public.logs add constraint logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.members add constraint members_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.order_notices add constraint order_notices_order_id_fkey FOREIGN KEY (order_id) REFERENCES craft_orders(id) ON DELETE CASCADE;
alter table public.photos add constraint photos_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.plans add constraint plans_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.stock add constraint stock_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.tonight add constraint tonight_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Indexes not created by constraints
CREATE INDEX IF NOT EXISTS chat_created_idx ON public.chat USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS chat_user_idx ON public.chat USING btree (user_id);
CREATE INDEX IF NOT EXISTS craft_goals_user_idx ON public.craft_goals USING btree (user_id);
CREATE INDEX IF NOT EXISTS craft_observations_product_idx ON public.craft_observations USING btree (product, created_at DESC);
CREATE INDEX IF NOT EXISTS craft_observations_user_idx ON public.craft_observations USING btree (user_id);
CREATE INDEX IF NOT EXISTS craft_orders_created_idx ON public.craft_orders USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS craft_orders_user_idx ON public.craft_orders USING btree (user_id);
CREATE INDEX IF NOT EXISTS craft_reservations_user_idx ON public.craft_reservations USING btree (user_id);
CREATE INDEX IF NOT EXISTS event_notices_member_idx ON public.event_notices USING btree (member_id);
CREATE INDEX IF NOT EXISTS event_rsvp_member_idx ON public.event_rsvp USING btree (member_id);
CREATE INDEX IF NOT EXISTS events_created_by_idx ON public.events USING btree (created_by);
CREATE INDEX IF NOT EXISTS events_starts_idx ON public.events USING btree (starts_at);
CREATE INDEX IF NOT EXISTS haul_shares_haul_idx ON public.haul_shares USING btree (haul_id);
CREATE INDEX IF NOT EXISTS haul_shares_member_idx ON public.haul_shares USING btree (member_id);
CREATE INDEX IF NOT EXISTS hauls_by_idx ON public.hauls USING btree (created_by);
CREATE INDEX IF NOT EXISTS hauls_event_idx ON public.hauls USING btree (event_id);
CREATE INDEX IF NOT EXISTS loans_borrower_idx ON public.loans USING btree (borrower_id);
CREATE INDEX IF NOT EXISTS loans_lender_idx ON public.loans USING btree (lender_id);
CREATE INDEX IF NOT EXISTS loans_order_idx ON public.loans USING btree (order_id);
CREATE INDEX IF NOT EXISTS logs_user_idx ON public.logs USING btree (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS members_handle_ci ON public.members USING btree (lower(handle));
CREATE UNIQUE INDEX IF NOT EXISTS members_single_owner ON public.members USING btree ((true)) WHERE (role = 'owner'::text);
CREATE INDEX IF NOT EXISTS news_published_idx ON public.news USING btree (published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS photos_user_idx ON public.photos USING btree (user_id);
CREATE INDEX IF NOT EXISTS plans_user_idx ON public.plans USING btree (user_id);

-- Functions
CREATE OR REPLACE FUNCTION public.hangar_objects()
 RETURNS TABLE(name text, etag text, size_bytes bigint)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'storage'
AS $function$
  select o.name, o.metadata->>'eTag', nullif(o.metadata->>'size','')::bigint
  from storage.objects o
  where o.bucket_id = 'hangar';
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select exists (select 1 from members where id = auth.uid() and approved and role in ('admin','owner')) $function$;

CREATE OR REPLACE FUNCTION public.is_approved()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select exists (select 1 from members where id = auth.uid() and approved) $function$;

CREATE OR REPLACE FUNCTION public.is_owner()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select exists (select 1 from members where id = auth.uid() and approved and role = 'owner') $function$;

CREATE OR REPLACE FUNCTION public.set_notify(p_discord boolean, p_email boolean)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  update public.members set notify_discord = p_discord, notify_email = p_email where id = auth.uid();
$function$;

CREATE OR REPLACE FUNCTION public.ai_bump()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if not exists (select 1 from members where id = auth.uid() and approved) then
    raise exception 'non approvato';
  end if;
  insert into ai_usage (user_id, day, calls) values (auth.uid(), current_date, 1)
  on conflict (user_id, day) do update set calls = ai_usage.calls + 1
  returning calls into n;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION public.event_rsvp_role_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' or new.role is distinct from old.role then
      new.role_at := case when new.role is null then null else now() end;
    else
      new.role_at := old.role_at;
    end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.haul_add(p_event uuid, p_shares jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
                                                                                                                                                          end $function$;

CREATE OR REPLACE FUNCTION public.haul_undo(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
                                                                                                                                                                                end $function$;

CREATE OR REPLACE FUNCTION public.loan_close(p_id uuid, p_outcome text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
                                                                      end $function$;

CREATE OR REPLACE FUNCTION public.make_backup(p_label text DEFAULT 'auto'::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

CREATE OR REPLACE FUNCTION public.members_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
                                                       end $function$;

CREATE OR REPLACE FUNCTION public.restore_backup(p_id bigint, p_sections text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

CREATE OR REPLACE FUNCTION public.set_profile(p_avatar text, p_spec text, p_ship text, p_clear_avatar boolean, p_bio text, p_fleet text[], p_hangar text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_approved() then raise exception 'Account non approvato'; end if;
  if p_avatar is not null and p_avatar not like 'data:image/%' then raise exception 'Immagine non valida'; end if;
  if p_bio is not null and char_length(p_bio) > 280 then raise exception 'La bio può avere al massimo 280 caratteri'; end if;
  if p_fleet is not null and (cardinality(p_fleet) > 80 or exists (select 1 from unnest(p_fleet) x where char_length(x) > 80)) then
    raise exception 'Elenco navi non valido'; end if;
  if nullif(trim(p_hangar), '') is not null and trim(p_hangar) !~ '^https://[^[:space:]]{3,190}$' then
    raise exception 'Il link dell''hangar deve iniziare con https://'; end if;
  update members set
    avatar = case when p_clear_avatar then null when p_avatar is not null then p_avatar else avatar end,
    spec   = nullif(trim(p_spec), ''),
    ship   = nullif(trim(p_ship), ''),
    bio    = nullif(trim(p_bio), ''),
    fleet  = coalesce(p_fleet, '{}'),
    hangar = nullif(trim(p_hangar), '')
  where id = auth.uid();
end $function$;

CREATE OR REPLACE FUNCTION public.use_plan(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare p plans%rowtype;
begin
  select * into p from plans where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'Voce non trovata'; end if;
  update stock set qty = greatest(qty - p.qty, 0), updated_at = now() where user_id = auth.uid() and item_id = p.item_id;
  delete from stock where user_id = auth.uid() and item_id = p.item_id and qty <= 0;
  insert into logs (user_id, item_id, name, cat, qty, note) values (auth.uid(), p.item_id, p.name, p.cat, p.qty, p.note);
  delete from plans where id = p_id;
end $function$;

-- Triggers
CREATE TRIGGER event_rsvp_role_at BEFORE INSERT OR UPDATE ON public.event_rsvp FOR EACH ROW EXECUTE FUNCTION event_rsvp_role_at();
CREATE TRIGGER members_guard BEFORE DELETE OR UPDATE ON public.members FOR EACH ROW EXECUTE FUNCTION members_guard();

-- Row level security
alter table public.ai_usage enable row level security;
alter table public.backups enable row level security;
alter table public.bp enable row level security;
alter table public.chat enable row level security;
alter table public.craft_goals enable row level security;
alter table public.craft_observations enable row level security;
alter table public.craft_orders enable row level security;
alter table public.craft_reservations enable row level security;
alter table public.event_notices enable row level security;
alter table public.event_rsvp enable row level security;
alter table public.events enable row level security;
alter table public.hangar_backup_log enable row level security;
alter table public.haul_shares enable row level security;
alter table public.hauls enable row level security;
alter table public.loans enable row level security;
alter table public.logs enable row level security;
alter table public.members enable row level security;
alter table public.news enable row level security;
alter table public.news_sync_runs enable row level security;
alter table public.order_notices enable row level security;
alter table public.photos enable row level security;
alter table public.plans enable row level security;
alter table public.stock enable row level security;
alter table public.tonight enable row level security;

-- Policies (public and storage)
create policy "leggi i tuoi" on public.ai_usage for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));
create policy backups_owner_select on public.backups for select to authenticated
  using (( SELECT is_owner() AS is_owner));
create policy leggi on public.bp for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "scrivi il tuo - delete" on public.bp for delete to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "scrivi il tuo - insert" on public.bp for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "scrivi il tuo - update" on public.bp for update to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "elimina messaggi" on public.chat for delete to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR is_admin()));
create policy "leggi chat" on public.chat for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "scrivi in chat" on public.chat for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND is_approved()));
create policy "obiettivi crea" on public.craft_goals for insert to authenticated
  with check ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy "obiettivi elimina" on public.craft_goals for delete to authenticated
  using ((( SELECT is_approved() AS is_approved) AND ((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin))));
create policy "obiettivi leggi" on public.craft_goals for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "stime crea" on public.craft_observations for insert to authenticated
  with check ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy "stime elimina" on public.craft_observations for delete to authenticated
  using ((( SELECT is_approved() AS is_approved) AND ((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin))));
create policy "stime leggi" on public.craft_observations for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "ordini crea" on public.craft_orders for insert to authenticated
  with check ((is_approved() AND (user_id = ( SELECT auth.uid() AS uid))));
create policy "ordini elimina" on public.craft_orders for delete to authenticated
  using ((is_approved() AND ((user_id = ( SELECT auth.uid() AS uid)) OR is_admin())));
create policy "ordini leggi" on public.craft_orders for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "ordini modifica" on public.craft_orders for update to authenticated
  using ((is_approved() AND ((user_id = ( SELECT auth.uid() AS uid)) OR is_admin())))
  with check ((is_approved() AND ((user_id = ( SELECT auth.uid() AS uid)) OR is_admin())));
create policy "prenotazioni crea" on public.craft_reservations for insert to authenticated
  with check ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM craft_orders o
  WHERE ((o.id = craft_reservations.order_id) AND (o.status = 'open'::text))))));
create policy "prenotazioni elimina" on public.craft_reservations for delete to authenticated
  using ((( SELECT is_approved() AS is_approved) AND ((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin) OR (EXISTS ( SELECT 1
   FROM craft_orders o
  WHERE ((o.id = craft_reservations.order_id) AND (o.user_id = ( SELECT auth.uid() AS uid))))))));
create policy "prenotazioni leggi" on public.craft_reservations for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "prenotazioni modifica" on public.craft_reservations for update to authenticated
  using ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))))
  with check ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy rsvp_delete on public.event_rsvp for delete to authenticated
  using (((member_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy rsvp_insert on public.event_rsvp for insert to authenticated
  with check (((member_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy rsvp_select on public.event_rsvp for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy rsvp_update on public.event_rsvp for update to authenticated
  using (((member_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)))
  with check (((member_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy events_delete on public.events for delete to authenticated
  using (((created_by = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));
create policy events_insert on public.events for insert to authenticated
  with check ((( SELECT is_approved() AS is_approved) AND (created_by = ( SELECT auth.uid() AS uid))));
create policy events_select on public.events for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy events_update on public.events for update to authenticated
  using (((created_by = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)))
  with check (((created_by = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));
create policy hbl_owner_select on public.hangar_backup_log for select to authenticated
  using (( SELECT is_owner() AS is_owner));
create policy "quote leggi" on public.haul_shares for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "bottini leggi" on public.hauls for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "prestiti annulla" on public.loans for delete to authenticated
  using ((( SELECT is_approved() AS is_approved) AND (lender_id = ( SELECT auth.uid() AS uid)) AND (status = 'open'::text)));
create policy "prestiti crea" on public.loans for insert to authenticated
  with check ((( SELECT is_approved() AS is_approved) AND (lender_id = ( SELECT auth.uid() AS uid)) AND (status = 'open'::text) AND (closed_at IS NULL)));
create policy "prestiti leggi" on public.loans for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "aggiungi il tuo" on public.logs for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND is_approved()));
create policy leggi on public.logs for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "admin eliminano membri" on public.members for delete to authenticated
  using (is_admin());
create policy "admin gestiscono membri" on public.members for update to authenticated
  using (is_admin())
  with check (is_admin());
create policy "crea il proprio profilo" on public.members for insert to authenticated
  with check (((id = ( SELECT auth.uid() AS uid)) AND (approved = false) AND (role = 'member'::text)));
create policy "leggi membri" on public.members for select to authenticated
  using (((id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_approved() AS is_approved)));
create policy "news elimina admin" on public.news for delete to authenticated
  using (is_admin());
create policy "news leggi" on public.news for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "aggiungi foto" on public.photos for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND is_approved() AND (path ~~ ((( SELECT auth.uid() AS uid))::text || '/%'::text)) AND (( SELECT count(*) AS count
   FROM photos p
  WHERE (p.user_id = ( SELECT auth.uid() AS uid))) < 12)));
create policy "elimina foto" on public.photos for delete to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) OR is_admin()));
create policy "leggi foto" on public.photos for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy leggi on public.plans for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "scrivi il tuo - delete" on public.plans for delete to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "scrivi il tuo - insert" on public.plans for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "scrivi il tuo - update" on public.plans for update to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "admin modificano magazzino - delete" on public.stock for delete to authenticated
  using (( SELECT is_admin() AS is_admin));
create policy "admin modificano magazzino - insert" on public.stock for insert to authenticated
  with check ((( SELECT is_admin() AS is_admin) AND (EXISTS ( SELECT 1
   FROM members m
  WHERE ((m.id = stock.user_id) AND m.approved)))));
create policy "admin modificano magazzino - update" on public.stock for update to authenticated
  using (( SELECT is_admin() AS is_admin))
  with check (( SELECT is_admin() AS is_admin));
create policy leggi on public.stock for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "scrivi il tuo - delete" on public.stock for delete to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "scrivi il tuo - insert" on public.stock for insert to authenticated
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "scrivi il tuo - update" on public.stock for update to authenticated
  using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)))
  with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_approved() AS is_approved)));
create policy "stasera aggiorna" on public.tonight for update to authenticated
  using ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))))
  with check ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy "stasera crea" on public.tonight for insert to authenticated
  with check ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy "stasera elimina" on public.tonight for delete to authenticated
  using ((( SELECT is_approved() AS is_approved) AND (user_id = ( SELECT auth.uid() AS uid))));
create policy "stasera leggi" on public.tonight for select to authenticated
  using (( SELECT is_approved() AS is_approved));
create policy "hangar carica" on storage.objects for insert to authenticated
  with check (((bucket_id = 'hangar'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text) AND ( SELECT is_approved() AS is_approved)));
create policy "hangar elimina" on storage.objects for delete to authenticated
  using (((bucket_id = 'hangar'::text) AND (((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text) OR is_admin())));
create policy "hangar leggi" on storage.objects for select to authenticated
  using (((bucket_id = 'hangar'::text) AND is_approved()));

-- Function grants
revoke all on function ai_bump() from public, anon, authenticated, service_role;
grant execute on function ai_bump() to authenticated;
revoke all on function event_rsvp_role_at() from public, anon, authenticated, service_role;
revoke all on function hangar_objects() from public, anon, authenticated, service_role;
grant execute on function hangar_objects() to service_role;
revoke all on function haul_add(uuid,jsonb) from public, anon, authenticated, service_role;
grant execute on function haul_add(uuid,jsonb) to authenticated;
revoke all on function haul_undo(uuid) from public, anon, authenticated, service_role;
grant execute on function haul_undo(uuid) to authenticated;
revoke all on function is_admin() from public, anon, authenticated, service_role;
grant execute on function is_admin() to authenticated;
revoke all on function is_approved() from public, anon, authenticated, service_role;
grant execute on function is_approved() to authenticated;
revoke all on function is_owner() from public, anon, authenticated, service_role;
grant execute on function is_owner() to authenticated, service_role;
revoke all on function loan_close(uuid,text) from public, anon, authenticated, service_role;
grant execute on function loan_close(uuid,text) to authenticated;
revoke all on function make_backup(text) from public, anon, authenticated, service_role;
revoke all on function members_guard() from public, anon, authenticated, service_role;
revoke all on function restore_backup(bigint,text[]) from public, anon, authenticated, service_role;
grant execute on function restore_backup(bigint,text[]) to authenticated;
revoke all on function set_notify(boolean,boolean) from public, anon, authenticated, service_role;
grant execute on function set_notify(boolean,boolean) to authenticated;
revoke all on function set_profile(text,text,text,boolean,text,text[],text) from public, anon, authenticated, service_role;
grant execute on function set_profile(text,text,text,boolean,text,text[],text) to authenticated;
revoke all on function use_plan(uuid) from public, anon, authenticated, service_role;
grant execute on function use_plan(uuid) to authenticated;

-- Table grants
revoke all on public.ai_usage from anon, authenticated, service_role;
grant select on public.ai_usage to authenticated;
grant maintain, references, trigger, truncate on public.ai_usage to service_role;
revoke all on public.backups from anon, authenticated, service_role;
grant select on public.backups to authenticated;
grant maintain, references, trigger, truncate on public.backups to service_role;
revoke all on public.bp from anon, authenticated, service_role;
grant delete, insert, select, update on public.bp to authenticated;
grant maintain, references, trigger, truncate on public.bp to service_role;
revoke all on public.chat from anon, authenticated, service_role;
grant delete, insert, select, update on public.chat to authenticated;
grant maintain, references, trigger, truncate on public.chat to service_role;
revoke all on public.craft_goals from anon, authenticated, service_role;
grant delete, insert, select, update on public.craft_goals to authenticated;
grant maintain, references, trigger, truncate on public.craft_goals to service_role;
revoke all on public.craft_observations from anon, authenticated, service_role;
grant delete, insert, select, update on public.craft_observations to authenticated;
grant maintain, references, trigger, truncate on public.craft_observations to service_role;
revoke all on public.craft_orders from anon, authenticated, service_role;
grant delete, insert, select, update on public.craft_orders to authenticated;
grant maintain, references, trigger, truncate on public.craft_orders to service_role;
revoke all on public.craft_reservations from anon, authenticated, service_role;
grant delete, insert, select, update on public.craft_reservations to authenticated;
grant maintain, references, trigger, truncate on public.craft_reservations to service_role;
revoke all on public.event_notices from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.event_notices to service_role;
revoke all on public.event_rsvp from anon, authenticated, service_role;
grant delete, insert, select, update on public.event_rsvp to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.event_rsvp to service_role;
revoke all on public.events from anon, authenticated, service_role;
grant delete, insert, select, update on public.events to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.events to service_role;
revoke all on public.hangar_backup_log from anon, authenticated, service_role;
grant select on public.hangar_backup_log to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate on public.hangar_backup_log to service_role;
revoke all on public.haul_shares from anon, authenticated, service_role;
grant select on public.haul_shares to authenticated;
grant maintain, references, trigger, truncate on public.haul_shares to service_role;
revoke all on public.hauls from anon, authenticated, service_role;
grant select on public.hauls to authenticated;
grant maintain, references, trigger, truncate on public.hauls to service_role;
revoke all on public.loans from anon, authenticated, service_role;
grant delete, insert, select on public.loans to authenticated;
grant maintain, references, trigger, truncate on public.loans to service_role;
revoke all on public.logs from anon, authenticated, service_role;
grant insert, select on public.logs to authenticated;
grant maintain, references, trigger, truncate on public.logs to service_role;
revoke all on public.members from anon, authenticated, service_role;
grant delete, insert, select, update on public.members to authenticated;
grant maintain, references, select, trigger, truncate on public.members to service_role;
revoke all on public.news from anon, authenticated, service_role;
grant delete, select on public.news to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.news to service_role;
revoke all on public.news_sync_runs from anon, authenticated, service_role;
grant insert, maintain, references, select, trigger, truncate on public.news_sync_runs to service_role;
revoke all on public.order_notices from anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate on public.order_notices to service_role;
revoke all on public.photos from anon, authenticated, service_role;
grant delete, insert, select, update on public.photos to authenticated;
grant maintain, references, trigger, truncate on public.photos to service_role;
revoke all on public.plans from anon, authenticated, service_role;
grant delete, insert, select, update on public.plans to authenticated;
grant maintain, references, trigger, truncate on public.plans to service_role;
revoke all on public.stock from anon, authenticated, service_role;
grant delete, insert, select, update on public.stock to authenticated;
grant maintain, references, trigger, truncate on public.stock to service_role;
revoke all on public.tonight from anon, authenticated, service_role;
grant delete, insert, select, update on public.tonight to authenticated;
grant maintain, references, trigger, truncate on public.tonight to service_role;

-- Sequence grants
grant select, usage on sequence public.hangar_backup_log_id_seq to service_role;
grant usage on sequence public.news_id_seq to service_role;
grant usage on sequence public.news_sync_runs_id_seq to service_role;

-- Default privileges
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;

-- Storage buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('backups', 'backups', 'f', null, null) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('hangar', 'hangar', 't', 2097152, '{image/jpeg,image/png,image/webp}'::text[]) on conflict (id) do nothing;

-- Realtime
alter publication supabase_realtime add table public.chat;
alter publication supabase_realtime add table public.events;

-- Cron jobs
select cron.schedule('backup-giornaliero', '30 2 * * *', $job$select public.make_backup('auto')$job$);
select cron.schedule('backup-hangar', '45 2 * * *', $job$select net.http_post(url := 'https://kvhfeeqgsifuajhnaotm.supabase.co/functions/v1/backup-hangar', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 60000);$job$);
select cron.schedule('event-reminders-15m', '*/15 * * * *', $job$ select net.http_post(url := 'https://kvhfeeqgsifuajhnaotm.supabase.co/functions/v1/event-reminders', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 30000) where exists (select 1 from public.events where starts_at > now() and starts_at <= now() + interval '24 hours'); $job$);
select cron.schedule('pulizia-giornaliera', '50 2 * * *', $job$
  delete from public.craft_reservations where expires_at < now() - interval '1 day';
  delete from public.tonight where day < current_date - 1;
  delete from public.ai_usage where day < current_date - 90;
$job$);
select cron.schedule('sync-news-daily', '17 6 * * *', $job$select net.http_post(url := 'https://kvhfeeqgsifuajhnaotm.supabase.co/functions/v1/sync-news', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 30000);$job$);

-- Refinery jobs (migration 20261217120000_refinery_jobs.sql)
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
