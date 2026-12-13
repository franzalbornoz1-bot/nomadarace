-- Development integration test: all changes are rolled back.
begin;
select set_config('request.jwt.claims',json_build_object('sub',(select id from auth.users where email='juegosfranz@gmail.com'),'email','juegosfranz@gmail.com','role','authenticated')::text,true);
set local role authenticated;
do $$
declare album_id uuid; original_version timestamptz; changed_version timestamptz; changed_rows integer;
begin
 if auth.uid() is null then raise exception 'Real Google admin account is required'; end if;
 insert into public.albums(title,created_by) values('Recorrido temporal SQL',auth.uid()) returning id,updated_at into album_id,original_version;
 update public.albums set title='Recorrido editado',event_date='2027-01-15',location='Santiago',description='Datos editados'
 where id=album_id and updated_at=original_version returning updated_at into changed_version;
 if changed_version is null or changed_version=original_version then raise exception 'Update/timestamp failed'; end if;
 update public.albums set title='Edición obsoleta' where id=album_id and updated_at=original_version;
 get diagnostics changed_rows = row_count;
 if changed_rows <> 0 then raise exception 'Stale edit overwrote current data'; end if;
 begin
  update public.albums set created_by='00000000-0000-4000-8000-000000000099' where id=album_id;
  raise exception 'Creator reassignment allowed';
 exception when insufficient_privilege then null; end;
 begin
  update public.albums set status='draft' where id=album_id;
  raise exception 'Protected status write allowed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000099","role":"authenticated"}',true);
do $$ declare n integer; begin
 update public.albums set title='No autorizado';
 get diagnostics n = row_count;
 if n <> 0 then raise exception 'Unauthorized update allowed'; end if;
end $$;
set local role anon;
do $$ begin
 begin update public.albums set title='Anónimo'; raise exception 'Anonymous update allowed';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
select 'PASS: admin editing, timestamp, stale version, protected columns, unauthorized and anonymous' as result;
