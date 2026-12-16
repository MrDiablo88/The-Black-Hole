create index if not exists events_created_by_idx on public.events(created_by);
create index if not exists event_rsvp_member_idx on public.event_rsvp(member_id);
create index if not exists event_notices_member_idx on public.event_notices(member_id);

drop policy if exists events_select on public.events;
drop policy if exists events_insert on public.events;
drop policy if exists events_update on public.events;
drop policy if exists events_delete on public.events;
create policy events_select on public.events for select to authenticated using ((select public.is_approved()));
create policy events_insert on public.events for insert to authenticated with check ((select public.is_approved()) and created_by = (select auth.uid()));
create policy events_update on public.events for update to authenticated using (created_by = (select auth.uid()) or (select public.is_admin())) with check (created_by = (select auth.uid()) or (select public.is_admin()));
create policy events_delete on public.events for delete to authenticated using (created_by = (select auth.uid()) or (select public.is_admin()));

drop policy if exists rsvp_write on public.event_rsvp;
create policy rsvp_insert on public.event_rsvp for insert to authenticated with check (member_id = (select auth.uid()) and (select public.is_approved()));
create policy rsvp_update on public.event_rsvp for update to authenticated using (member_id = (select auth.uid()) and (select public.is_approved())) with check (member_id = (select auth.uid()) and (select public.is_approved()));
create policy rsvp_delete on public.event_rsvp for delete to authenticated using (member_id = (select auth.uid()) and (select public.is_approved()));
