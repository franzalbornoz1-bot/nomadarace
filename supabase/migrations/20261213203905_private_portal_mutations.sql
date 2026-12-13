alter function public.manage_portal_member(text,text,boolean) set schema portal_private;
alter function public.record_portal_login() set schema portal_private;
create function public.manage_portal_member(target_email text, target_role text, target_active boolean)
returns void language sql security invoker set search_path = '' as $$
 select portal_private.manage_portal_member(target_email,target_role,target_active)
$$;
create function public.record_portal_login() returns void
language sql security invoker set search_path = '' as $$
 select portal_private.record_portal_login()
$$;
revoke all on function public.manage_portal_member(text,text,boolean) from public,anon;
revoke all on function public.record_portal_login() from public,anon;
grant execute on function public.manage_portal_member(text,text,boolean) to authenticated;
grant execute on function public.record_portal_login() to authenticated;
