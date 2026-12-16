create table public.news (
  id bigint generated always as identity primary key,
  rsi_id bigint not null unique,
  channel text not null check (char_length(channel) <= 40),
  title text not null check (char_length(title) between 1 and 200),
  excerpt text check (excerpt is null or char_length(excerpt) <= 400),
  url text not null check (url like 'https://robertsspaceindustries.com/%' and char_length(url) <= 300),
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create index news_published_idx on public.news (published_at desc nulls last);

-- registro dei lanci di sincronizzazione (serve per il limite di frequenza)
create table public.news_sync_runs (
  id bigint generated always as identity primary key,
  ran_at timestamptz not null default now(),
  found int not null default 0,
  inserted int not null default 0,
  note text
);

alter table public.news enable row level security;
alter table public.news_sync_runs enable row level security;
revoke all on public.news from anon;
revoke all on public.news_sync_runs from anon, authenticated;

create policy "news leggi" on public.news for select to authenticated using (public.is_approved());
create policy "news elimina admin" on public.news for delete to authenticated using (public.is_admin());
