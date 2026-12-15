create or replace function portal_private.current_role() returns text
language sql stable security definer set search_path = '' as $$
 select m.role
 from public.portal_members m
 join auth.users u on lower(u.email) = m.email
 where u.id = (select auth.uid()) and u.email_confirmed_at is not null and m.active
 and (
   u.raw_app_meta_data->>'provider' = 'google'
   or (u.raw_app_meta_data->>'provider' = 'email' and m.email = 'chris@nomada-race.example.com' and m.role = 'admin')
 )
$$;

insert into public.portal_members(email, role, active)
values ('chris@nomada-race.example.com', 'admin', true)
on conflict(email) do nothing;
