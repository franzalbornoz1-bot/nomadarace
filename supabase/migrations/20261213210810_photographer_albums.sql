create table public.albums (
 id uuid primary key default gen_random_uuid(),
 title text not null check (length(trim(title)) between 1 and 160),
 description text check (length(description) <= 2000),
 event_date date,
 location text check (length(location) <= 200),
 status text not null default 'draft' check (status = 'draft'),
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index albums_created_by_idx on public.albums(created_by);
create index albums_created_at_idx on public.albums(created_at desc);
alter table public.albums enable row level security;
revoke all on public.albums from public, anon, authenticated;
grant select, insert on public.albums to authenticated;
create policy "approved operators read albums" on public.albums for select to authenticated
 using ((select portal_private.current_role()) in ('admin','superadmin'));
create policy "approved operators create drafts" on public.albums for insert to authenticated
 with check ((select portal_private.current_role()) in ('admin','superadmin') and created_by = (select auth.uid()) and status = 'draft');
