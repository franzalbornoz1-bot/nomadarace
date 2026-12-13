grant update(title, event_date, location, description) on public.albums to authenticated;
create policy "approved operators edit albums" on public.albums for update to authenticated
 using ((select portal_private.current_role()) in ('admin','superadmin'))
 with check ((select portal_private.current_role()) in ('admin','superadmin'));
create function portal_private.touch_album() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 new.updated_at := clock_timestamp();
 return new;
end $$;
revoke all on function portal_private.touch_album() from public,anon,authenticated;
create trigger albums_updated_at before update on public.albums
 for each row execute function portal_private.touch_album();
