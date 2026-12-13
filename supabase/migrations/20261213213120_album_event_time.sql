alter table public.albums add column event_time time without time zone check (event_time < time '24:00:00');
grant update(event_time) on public.albums to authenticated;
