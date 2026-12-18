-- Extra automatic database backup every morning at 07:00 Italian time.
-- pg_cron runs in UTC, so the job fires at 05:00 and 06:00 UTC and only acts when it is 07:00 in Europe/Rome (handles daylight saving).
select cron.unschedule('backup-mattina') where exists (select 1 from cron.job where jobname = 'backup-mattina');
select cron.schedule('backup-mattina', '0 5,6 * * *',
  $$select public.make_backup('auto') where extract(hour from now() at time zone 'Europe/Rome') = 7$$);
