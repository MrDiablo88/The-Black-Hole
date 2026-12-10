-- Equipaggio degli eventi (0.19.0): chi partecipa può indicare la nave e il ruolo.
-- Colonne facoltative: le risposte esistenti e i backup precedenti restano validi.
alter table public.event_rsvp add column if not exists ship text constraint event_rsvp_ship_check check (char_length(ship) <= 80);
alter table public.event_rsvp add column if not exists role text constraint event_rsvp_role_check check (role in ('Mining', 'Scorta', 'Trasporto', 'Raffineria'));
