-- Run only against isolated development; every fixture is rolled back.
begin;
insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data)
values ('00000000-0000-4000-8000-000000000001','franzalbornoz1@gmail.com',now(),'{"provider":"google"}'),
('00000000-0000-4000-8000-000000000002','admin-test@example.invalid',now(),'{"provider":"google"}'),
('00000000-0000-4000-8000-000000000003','denied-test@example.invalid',now(),'{"provider":"google"}');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","email":"franzalbornoz1@gmail.com","role":"authenticated"}',true);
select public.manage_portal_member('admin-test@example.invalid','admin',true);
select public.record_portal_login();
do $$ begin
 if (select count(*) from public.portal_members) <> 2 then raise exception 'Owner cannot list users'; end if;
 begin
  perform public.manage_portal_member('franzalbornoz1@gmail.com','admin',false);
  raise exception 'Owner protection failed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","email":"admin-test@example.invalid","role":"authenticated"}',true);
select public.record_portal_login();
do $$ begin
 if (select count(*) from public.portal_members) <> 1 then raise exception 'Admin sees other users'; end if;
 begin
  perform public.manage_portal_member('attacker@example.invalid','superadmin',true);
  raise exception 'Admin escalated';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.portal_members(email,role) values('attacker@example.invalid','superadmin');
  raise exception 'Direct write succeeded';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","email":"franzalbornoz1@gmail.com","role":"authenticated"}',true);
select public.manage_portal_member('admin-test@example.invalid','admin',false);
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","email":"admin-test@example.invalid","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.portal_members) <> 0 then raise exception 'Revoked member still visible'; end if;
 begin perform public.record_portal_login(); raise exception 'Revoked member allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","email":"denied-test@example.invalid","role":"authenticated"}',true);
do $$ begin
 if (select count(*) from public.portal_members) <> 0 then raise exception 'Unauthorized member visible'; end if;
 begin perform public.record_portal_login(); raise exception 'Unauthorized member allowed';
 exception when insufficient_privilege then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform public.record_portal_login(); raise exception 'Anonymous login allowed';
 exception when insufficient_privilege then null; end;
 begin perform public.manage_portal_member('attacker@example.invalid','superadmin',true); raise exception 'Anonymous write allowed';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'PASS: owner, admin, revocation, unauthorized, anonymous, direct-write protections' as result;
