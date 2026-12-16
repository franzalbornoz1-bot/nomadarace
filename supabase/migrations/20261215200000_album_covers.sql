alter table public.albums add column cover_path text check (cover_path ~ '^[0-9a-f-]{36}[.]webp$');
grant select(cover_path) on public.albums to anon;
grant update(cover_path) on public.albums to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('album-covers','album-covers',false,120000,array['image/webp']);
create policy "listed album covers" on storage.objects for select to anon
using (bucket_id='album-covers' and exists (select 1 from public.albums a where a.cover_path=storage.objects.name));
create policy "operator covers read" on storage.objects for select to authenticated
using (bucket_id='album-covers' and (select portal_private.current_role()) in ('admin','superadmin'));
create policy "operator covers upload" on storage.objects for insert to authenticated
with check (bucket_id='album-covers' and name ~ '^[0-9a-f-]{36}[.]webp$' and (select portal_private.current_role()) in ('admin','superadmin'));
create policy "operator orphan covers cleanup" on storage.objects for delete to authenticated
using (bucket_id='album-covers' and (select portal_private.current_role()) in ('admin','superadmin')
and not exists (select 1 from public.albums a where a.cover_path=storage.objects.name));
