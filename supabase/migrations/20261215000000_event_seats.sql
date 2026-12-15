-- Event seats per role (0.25.0): the creator can limit seats for each role; extra answers go on a waitlist.
-- Optional columns: events without seats and older backups stay valid.
alter table public.events add column if not exists seats jsonb
  constraint events_seats_check check (seats is null or (jsonb_typeof(seats) = 'object' and char_length(seats::text) <= 200));
-- when the role was chosen: orders the waitlist (first come, first seated)
alter table public.event_rsvp add column if not exists role_at timestamptz;
