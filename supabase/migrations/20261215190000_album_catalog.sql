alter table public.albums add column catalog_visible boolean not null default false;
update public.albums set catalog_visible=true where id='9ae6b20a-666a-4d34-a6ee-80e2929aca2b';
grant update(catalog_visible) on public.albums to authenticated;
grant select(id,title,event_date,location) on public.albums to anon;
create policy "listed race cards" on public.albums for select to anon using (catalog_visible);

