create table portal_private.photo_orders (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id),
  photo_ids uuid[] not null check (cardinality(photo_ids) between 1 and 20),
  unit_price_clp integer not null check (unit_price_clp between 1 and 1000000),
  provider text not null check (length(provider) between 1 and 32),
  payment_id text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'cancelled')),
  is_test boolean not null,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (provider, payment_id),
  check (status <> 'paid' or (paid_at is not null and payment_id is not null))
);

alter table portal_private.photo_orders enable row level security;
revoke all on portal_private.photo_orders from public, anon, authenticated;
create index photo_orders_sales_month on portal_private.photo_orders (is_test, paid_at) where status = 'paid';

create function portal_private.photo_sales_month(requested_month date, test_orders boolean)
returns table(order_count bigint, photo_count bigint, total_clp bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if portal_private.current_role() is distinct from 'admin'
     and portal_private.current_role() is distinct from 'superadmin' then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if requested_month is null or extract(day from requested_month) <> 1 or test_orders is null then
    raise exception 'Invalid report period' using errcode = '22023';
  end if;
  return query
  select count(*), coalesce(sum(cardinality(o.photo_ids)), 0),
         coalesce(sum(cardinality(o.photo_ids)::bigint * o.unit_price_clp), 0)::bigint
  from portal_private.photo_orders as o
  where o.status = 'paid' and o.is_test = test_orders
    and o.paid_at >= (requested_month::timestamp at time zone 'America/Santiago')
    and o.paid_at < ((requested_month + interval '1 month') at time zone 'America/Santiago');
end;
$$;

create function public.photo_sales_month(requested_month date, test_orders boolean)
returns table(order_count bigint, photo_count bigint, total_clp bigint)
language sql stable security invoker set search_path = '' as $$
  select * from portal_private.photo_sales_month(requested_month, test_orders)
$$;

revoke all on function portal_private.photo_sales_month(date, boolean) from public, anon;
revoke all on function public.photo_sales_month(date, boolean) from public, anon;
grant execute on function portal_private.photo_sales_month(date, boolean) to authenticated;
grant execute on function public.photo_sales_month(date, boolean) to authenticated;

create function public.create_photo_checkout(album uuid, photos uuid[], price integer)
returns uuid language sql security definer set search_path = '' as $$
  insert into portal_private.photo_orders(album_id, photo_ids, unit_price_clp, provider, is_test)
  values (album, photos, price, 'mercado_pago', true)
  returning id
$$;

create function public.record_photo_checkout_payment(order_id uuid, provider_id text, amount integer, state text, approved_at timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare changed boolean;
begin
  if state not in ('paid', 'refunded') then return false; end if;
  update portal_private.photo_orders as o
  set status = state, payment_id = provider_id, paid_at = coalesce(o.paid_at, approved_at)
  where o.id = order_id and o.provider = 'mercado_pago' and o.is_test
    and cardinality(o.photo_ids)::bigint * o.unit_price_clp = amount
    and ((state = 'paid' and approved_at is not null and o.status = 'pending' and o.payment_id is null)
      or (state = 'refunded' and o.status in ('pending', 'paid') and (o.payment_id is null or o.payment_id = provider_id)))
  returning true into changed;
  return coalesce(changed, false);
exception when unique_violation then
  return false;
end;
$$;

revoke all on function public.create_photo_checkout(uuid, uuid[], integer) from public, anon, authenticated;
revoke all on function public.record_photo_checkout_payment(uuid, text, integer, text, timestamptz) from public, anon, authenticated;
grant execute on function public.create_photo_checkout(uuid, uuid[], integer) to service_role;
grant execute on function public.record_photo_checkout_payment(uuid, text, integer, text, timestamptz) to service_role;
