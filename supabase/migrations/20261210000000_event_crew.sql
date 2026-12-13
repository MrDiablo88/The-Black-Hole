-- Event crew (0.19.0): attendees can set ship and role.
-- Optional columns: existing answers and older backups stay valid.
alter table public.event_rsvp add column if not exists ship text constraint event_rsvp_ship_check check (char_length(ship) <= 80);
alter table public.event_rsvp add column if not exists role text constraint event_rsvp_role_check check (role in ('Mining', 'Scorta', 'Trasporto', 'Raffineria'));
