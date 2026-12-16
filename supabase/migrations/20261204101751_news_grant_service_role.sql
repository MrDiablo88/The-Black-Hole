delete from public.news where rsi_id = 21470 and excerpt = 'test';

-- la funzione sync-news scrive con service_role (che bypassa RLS ma richiede i GRANT)
grant select, insert, update, delete on public.news to service_role;
grant select, insert on public.news_sync_runs to service_role;
grant usage on sequence public.news_sync_runs_id_seq to service_role;
grant usage on sequence public.news_id_seq to service_role;

-- utenti normali: solo lettura e cancellazione da admin (già gestita da RLS)
revoke insert, update, truncate on public.news from authenticated;
revoke truncate, references, trigger on public.news from authenticated;
