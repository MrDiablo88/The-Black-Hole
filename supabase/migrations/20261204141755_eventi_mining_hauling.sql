
alter table public.members
  add column if not exists notify_discord boolean not null default true,
  add column if not exists notify_email boolean not null default true;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('mining','hauling')),
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  location text check (char_length(location) <= 200),
  starts_at timestamptz not null,
  created_by uuid not null default auth.uid() references public.members(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists events_starts_idx on public.events(starts_at);

create table if not exists public.event_rsvp (
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  status text not null default 'yes' check (status in ('yes','no','maybe')),
  primary key (event_id, member_id)
);

create table if not exists public.event_notices (
  event_id uuid not null references public.events(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  channel text not null check (channel in ('discord','email')),
  kind text not null check (kind in ('reminder24h','reminder1h')),
  sent_at timestamptz not null default now(),
  primary key (event_id, member_id, channel, kind)
);

alter table public.events enable row level security;
alter table public.event_rsvp enable row level security;
alter table public.event_notices enable row level security;

create policy events_select on public.events for select to authenticated
  using (public.is_approved());
create policy events_insert on public.events for insert to authenticated
  with check (public.is_approved() and created_by = auth.uid());
create policy events_update on public.events for update to authenticated
  using (created_by = auth.uid() or public.is_admin())
  with check (created_by = auth.uid() or public.is_admin());
create policy events_delete on public.events for delete to authenticated
  using (created_by = auth.uid() or public.is_admin());

create policy rsvp_select on public.event_rsvp for select to authenticated
  using (public.is_approved());
create policy rsvp_write on public.event_rsvp for all to authenticated
  using (member_id = auth.uid() and public.is_approved())
  with check (member_id = auth.uid() and public.is_approved());

revoke all on public.events, public.event_rsvp, public.event_notices from anon;
grant select, insert, update, delete on public.events, public.event_rsvp to authenticated;
grant all on public.events, public.event_rsvp, public.event_notices to service_role;

create or replace function public.set_notify(p_discord boolean, p_email boolean)
returns void language sql security definer set search_path = public as $$
  update public.members set notify_discord = p_discord, notify_email = p_email where id = auth.uid();
$$;
revoke execute on function public.set_notify(boolean, boolean) from public, anon;
grant execute on function public.set_notify(boolean, boolean) to authenticated;

