-- Development only. Fixtures roll back; no album remains after the test.
begin;
select set_config('request.jwt.claims', json_build_object('sub',(select id from auth.users where email='juegosfranz@gmail.com'),'email','juegosfranz@gmail.com','role','authenticated')::text,true);
set local role authenticated;
do $$ begin
 if auth.uid() is null then raise exception 'Admin must complete real Google login before this test'; end if;
 insert into public.albums(title,created_by) values('Prueba temporal de álbum',auth.uid());
 if not exists(select 1 from public.albums where title='Prueba temporal de álbum') then raise exception 'Album read failed'; end if;
 begin
  delete from public.albums where title='Prueba temporal de álbum';
  raise exception 'Admin deletion unexpectedly allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000099","role":"authenticated"}',true);
do $$ begin
 if exists(select 1 from public.albums) then raise exception 'Unauthorized read allowed'; end if;
 begin
  insert into public.albums(title,created_by) values('Denied',auth.uid());
  raise exception 'Unauthorized insert allowed';
 exception when insufficient_privilege then null; end;
end $$;
set local role anon;
do $$ begin
 begin perform count(*) from public.albums; raise exception 'Anonymous read allowed';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'PASS: admin create/read, no delete, unauthorized and anonymous denied' as result;
