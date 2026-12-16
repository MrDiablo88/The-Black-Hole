-- il nome deve essere presente e di al massimo 30 caratteri (il sito già limita a 30, ora lo garantisce anche il DB)
alter table public.members
  add constraint members_handle_len check (handle is not null and char_length(trim(handle)) between 1 and 30);

-- use_plan è eseguibile solo da utenti loggati (il controllo di proprietà è già dentro la funzione)
revoke execute on function public.use_plan(uuid) from public, anon;
