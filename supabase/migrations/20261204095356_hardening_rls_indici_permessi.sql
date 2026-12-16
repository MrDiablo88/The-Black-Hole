-- 1. RLS: auth.uid() valutato una sola volta per query (performance)
drop policy if exists "elimina messaggi" on public.chat;
create policy "elimina messaggi" on public.chat for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "scrivi in chat" on public.chat;
create policy "scrivi in chat" on public.chat for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "crea il proprio profilo" on public.members;
create policy "crea il proprio profilo" on public.members for insert to authenticated
  with check (id = (select auth.uid()) and approved = false and role = 'member');

drop policy if exists "leggi membri" on public.members;
create policy "leggi membri" on public.members for select to authenticated
  using (id = (select auth.uid()) or public.is_approved());

drop policy if exists "aggiungi il tuo" on public.logs;
create policy "aggiungi il tuo" on public.logs for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "leggi i tuoi" on public.ai_usage;
create policy "leggi i tuoi" on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "aggiungi foto" on public.photos;
create policy "aggiungi foto" on public.photos for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_approved()
    and path like ((select auth.uid())::text || '/%')
    and (select count(*) from public.photos p where p.user_id = (select auth.uid())) < 12
  );

drop policy if exists "elimina foto" on public.photos;
create policy "elimina foto" on public.photos for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- 2. "scrivi il tuo" era ALL e si sovrapponeva a "leggi" in SELECT: la separo in INSERT/UPDATE/DELETE
drop policy if exists "scrivi il tuo" on public.stock;
create policy "scrivi il tuo - insert" on public.stock for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved());
create policy "scrivi il tuo - update" on public.stock for update to authenticated
  using (user_id = (select auth.uid()) and public.is_approved())
  with check (user_id = (select auth.uid()) and public.is_approved());
create policy "scrivi il tuo - delete" on public.stock for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "scrivi il tuo" on public.bp;
create policy "scrivi il tuo - insert" on public.bp for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved());
create policy "scrivi il tuo - update" on public.bp for update to authenticated
  using (user_id = (select auth.uid()) and public.is_approved())
  with check (user_id = (select auth.uid()) and public.is_approved());
create policy "scrivi il tuo - delete" on public.bp for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_approved());

drop policy if exists "scrivi il tuo" on public.plans;
create policy "scrivi il tuo - insert" on public.plans for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_approved());
create policy "scrivi il tuo - update" on public.plans for update to authenticated
  using (user_id = (select auth.uid()) and public.is_approved())
  with check (user_id = (select auth.uid()) and public.is_approved());
create policy "scrivi il tuo - delete" on public.plans for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_approved());

-- 3. Storage bucket "hangar": auth.uid() ottimizzato; lettura solo per membri approvati
drop policy if exists "hangar carica" on storage.objects;
create policy "hangar carica" on storage.objects for insert to authenticated
  with check (bucket_id = 'hangar' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "hangar elimina" on storage.objects;
create policy "hangar elimina" on storage.objects for delete to authenticated
  using (bucket_id = 'hangar' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));

drop policy if exists "hangar leggi" on storage.objects;
create policy "hangar leggi" on storage.objects for select to authenticated
  using (bucket_id = 'hangar' and public.is_approved());

-- 4. Funzioni SECURITY DEFINER: niente esecuzione per utenti anonimi
revoke execute on function public.is_admin() from anon, public;
revoke execute on function public.is_approved() from anon, public;
revoke execute on function public.set_profile(text, text, text, boolean, text, text[], text) from anon, public;
revoke execute on function public.ai_bump() from anon, public;

-- 5. search_path fisso su use_plan
alter function public.use_plan(uuid) set search_path = public;

-- 6. Indici sulle foreign key senza copertura
create index if not exists chat_user_id_idx on public.chat (user_id);
create index if not exists logs_user_id_idx on public.logs (user_id);
create index if not exists photos_user_id_idx on public.photos (user_id);
create index if not exists plans_user_id_idx on public.plans (user_id);
