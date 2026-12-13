-- Event reminders take 3-5 seconds even with no events: with the default pg_net timeout (5 s)
-- many calls timed out. Raised to 30 seconds, like the other scheduled functions.
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'event-reminders-15m'),
  command := $$ select net.http_post(url := 'https://kvhfeeqgsifuajhnaotm.supabase.co/functions/v1/event-reminders', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 30000); $$
);
