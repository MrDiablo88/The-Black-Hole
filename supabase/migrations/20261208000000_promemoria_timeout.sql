-- I promemoria eventi impiegano 3-5 secondi anche senza eventi: con il limite predefinito di pg_net (5 s)
-- molte chiamate scadevano. Il limite passa a 30 secondi, come per le altre funzioni pianificate.
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'event-reminders-15m'),
  command := $$ select net.http_post(url := 'https://kvhfeeqgsifuajhnaotm.supabase.co/functions/v1/event-reminders', headers := '{"Content-Type":"application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 30000); $$
);
