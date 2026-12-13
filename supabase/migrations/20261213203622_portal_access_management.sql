alter table public.portal_members add column id uuid not null default gen_random_uuid() unique;
alter table public.portal_members add column updated_at timestamptz not null default now();
alter table public.portal_members add column last_login_at timestamptz;
create schema if not exists portal_private;
revoke all on schema portal_private from public;
grant usage on schema portal_private to authenticated;

-- Trusted lookup uses the current auth record, never editable user_metadata.
create function portal_private.current_role() returns text
language sql stable security definer set search_path = '' as $$
 select m.role from public.portal_members m join auth.users u on lower(u.email) = m.email
 where u.id = (select auth.uid()) and u.email_confirmed_at is not null
 and u.raw_app_meta_data->>'provider' = 'google' and m.active
$$;
revoke all on function portal_private.current_role() from public, anon;
grant execute on function portal_private.current_role() to authenticated;

create policy "owner reads memberships" on public.portal_members for select to authenticated
using ((select portal_private.current_role()) = 'superadmin');

create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 action text not null,
 target_id uuid references public.portal_members(id),
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public, anon, authenticated;
grant select on public.audit_logs to authenticated;
create policy "owner reads audit" on public.audit_logs for select to authenticated
using ((select portal_private.current_role()) = 'superadmin');
create index audit_logs_created_at_idx on public.audit_logs(created_at desc);
create index audit_logs_actor_id_idx on public.audit_logs(actor_id);
create index audit_logs_target_id_idx on public.audit_logs(target_id);

create function public.manage_portal_member(target_email text, target_role text, target_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare member_id uuid; previous jsonb; actor_email text;
begin
 if auth.uid() is null or portal_private.current_role() is distinct from 'superadmin' then
  raise exception 'Forbidden' using errcode = '42501';
 end if;
 target_email := lower(trim(target_email));
 if target_email is null or length(target_email) > 254 or target_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 or target_role is null or target_role not in ('superadmin','admin') or target_active is null then
  raise exception 'Invalid member';
 end if;
 select lower(email) into actor_email from auth.users where id = auth.uid();
 if target_email = actor_email or target_email = 'franzalbornoz1@gmail.com' then
  raise exception 'Protected account' using errcode = '42501';
 end if;
 -- Serialize edits, including concurrent revocations, and recheck authorization.
 perform pg_advisory_xact_lock(739124801);
 if portal_private.current_role() is distinct from 'superadmin' then
  raise exception 'Forbidden' using errcode = '42501';
 end if;
 select to_jsonb(m) into previous from public.portal_members m where email = target_email for update;
 insert into public.portal_members(email, role, active) values(target_email, target_role, target_active)
 on conflict(email) do update set role = excluded.role, active = excluded.active, updated_at = now()
 returning id into member_id;
 insert into public.audit_logs(actor_id, action, target_id, details)
 values(auth.uid(), 'member.saved', member_id, jsonb_build_object('before',previous,'email',target_email,'role',target_role,'active',target_active));
end $$;
revoke all on function public.manage_portal_member(text,text,boolean) from public, anon;
grant execute on function public.manage_portal_member(text,text,boolean) to authenticated;

create function public.record_portal_login() returns void
language plpgsql security definer set search_path = '' as $$
declare member_id uuid;
begin
 if auth.uid() is null or portal_private.current_role() is null then
  raise exception 'Forbidden' using errcode = '42501';
 end if;
 update public.portal_members set last_login_at = now(), updated_at = now()
 where email = (select lower(email) from auth.users where id = auth.uid()) and active returning id into member_id;
 insert into public.audit_logs(actor_id,action,target_id) values(auth.uid(),'session.login',member_id);
end $$;
revoke all on function public.record_portal_login() from public, anon;
grant execute on function public.record_portal_login() to authenticated;
