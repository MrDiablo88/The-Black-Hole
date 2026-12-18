-- One database backup, at a single time: 07:00 Italian time, every other day (from 2026-12-19).
-- pg_cron runs in UTC, so the job fires at 05:00 and 06:00 UTC and only acts at 07:00 in Europe/Rome (handles daylight saving).
-- The previous 02:30 UTC job is removed; existing backups are untouched.
select cron.unschedule('backup-giornaliero') where exists (select 1 from cron.job where jobname = 'backup-giornaliero');
select cron.unschedule('backup-mattina') where exists (select 1 from cron.job where jobname = 'backup-mattina');
select cron.schedule('backup-mattina', '0 5,6 * * *',
  $$select public.make_backup('auto')
    where extract(hour from now() at time zone 'Europe/Rome') = 7
      and ((now() at time zone 'Europe/Rome')::date - date '2026-12-19') % 2 = 0$$);
