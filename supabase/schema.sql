-- Perfect Silhouette store database (Supabase / Postgres)
-- Run once in the client's Supabase project. Then seed products with seed.sql.

create table if not exists products    (id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists collections (id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists orders      (id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists customers   (id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists discounts   (id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists settings    (id text primary key, data jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now());
create table if not exists admins      (email text primary key, created_at timestamptz default now());
create sequence if not exists order_number start 1001;

-- admin check
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- the first account created becomes the owner; later sign-ups are not admins until added
create or replace function public.first_user_is_owner() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from admins) then insert into admins(email) values (lower(new.email)); end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created_owner on auth.users;
create trigger on_auth_user_created_owner after insert on auth.users for each row execute function public.first_user_is_owner();

-- row level security
alter table products enable row level security;
alter table collections enable row level security;
alter table orders enable row level security;
alter table customers enable row level security;
alter table discounts enable row level security;
alter table settings enable row level security;
alter table admins enable row level security;

do $$ declare t text; begin
  foreach t in array array['products','collections','settings'] loop
    execute format('drop policy if exists "public read" on %I', t);
    execute format('create policy "public read" on %I for select using (true)', t);
  end loop;
  foreach t in array array['products','collections','settings','orders','customers','discounts'] loop
    execute format('drop policy if exists "admin all" on %I', t);
    execute format('create policy "admin all" on %I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
drop policy if exists "admin read admins" on admins;
create policy "admin read admins" on admins for select to authenticated using (public.is_admin());
drop policy if exists "admin manage admins" on admins;
create policy "admin manage admins" on admins for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- discount lookup for checkout (does not expose the full list)
create or replace function public.check_discount(p_code text) returns jsonb language sql stable security definer set search_path = public as $$
  select data from discounts where id = upper(trim(p_code)) and coalesce((data->>'active')::boolean, false);
$$;

-- place an order from the storefront: prices, discount and shipping are recalculated on the server
create or replace function public.place_order(p_order jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  it jsonb; items jsonb := '[]'::jsonb; prod jsonb; v jsonb; price int; sub int := 0; qty int;
  disc jsonb; off int := 0; ship int; s jsonb; num int; oid text; cust jsonb; email text; free_ship boolean := false;
begin
  if jsonb_array_length(coalesce(p_order->'items','[]'::jsonb)) = 0 then raise exception 'Cart is empty'; end if;
  for it in select * from jsonb_array_elements(p_order->'items') loop
    select data into prod from products where id = it->>'h';
    if prod is null or coalesce(prod->>'status','active') = 'draft' then raise exception 'A product in your bag is no longer available'; end if;
    v := prod->'v'->((it->>'vi')::int);
    if v is null or coalesce((v->>5)::int, 0) = 0 then raise exception '% is sold out in that option', prod->>'t'; end if;
    price := round((v->>3)::numeric * 100); qty := greatest(1, least(99, coalesce((it->>'q')::int, 1)));
    sub := sub + price * qty;
    items := items || jsonb_build_object('k', it->>'k', 'h', it->>'h', 'vi', (it->>'vi')::int, 't', prod->>'t', 'o', it->>'o', 'p', price, 'q', qty, 'img', prod->'i'->>0);
  end loop;
  select data into s from settings where id = 'store';
  s := coalesce(s, '{"shipFlat":8,"freeOver":100}'::jsonb);
  if coalesce(p_order->>'discountCode','') <> '' then
    select data into disc from discounts where id = upper(p_order->>'discountCode') and coalesce((data->>'active')::boolean,false);
    if disc is not null and (coalesce(disc->>'ends','') = '' or (disc->>'ends')::date >= current_date) and sub >= coalesce((disc->>'min')::numeric,0)*100 then
      if disc->>'type' = 'percent' then off := round(sub * (disc->>'value')::numeric / 100);
      elsif disc->>'type' = 'fixed' then off := least(sub, round((disc->>'value')::numeric * 100));
      elsif disc->>'type' = 'shipping' then free_ship := true; end if;
    else disc := null; end if;
  end if;
  ship := case when free_ship or sub > coalesce((s->>'freeOver')::numeric,100)*100 then 0 else round(coalesce((s->>'shipFlat')::numeric,8)*100) end;
  num := nextval('order_number');
  oid := 'PS' || num;
  insert into orders(id, data) values (oid, jsonb_build_object(
    'id', oid, 'number', num, 'date', now(), 'customer', p_order->'customer', 'items', items,
    'subtotal', sub, 'discount', off, 'discountCode', case when disc is null then '' else disc->>'code' end,
    'shipping', ship, 'total', sub - off + ship, 'note', coalesce(p_order->>'note',''),
    'status', 'open', 'payment', 'pending', 'fulfillment', 'unfulfilled', 'source', 'web',
    'log', jsonb_build_array(jsonb_build_object('t', now(), 'm', 'Order placed'))));
  email := lower(coalesce(p_order->'customer'->>'email',''));
  if email <> '' then
    select data into cust from customers where id = email;
    cust := coalesce(cust, jsonb_build_object('email', email, 'created', now(), 'notes', ''))
      || jsonb_build_object('first', p_order->'customer'->>'first', 'last', p_order->'customer'->>'last', 'phone', p_order->'customer'->>'phone',
         'address', concat_ws(', ', p_order->'customer'->>'address1', p_order->'customer'->>'city', p_order->'customer'->>'state', p_order->'customer'->>'zip'));
    insert into customers(id, data) values (email, cust) on conflict (id) do update set data = excluded.data, updated_at = now();
  end if;
  return jsonb_build_object('id', oid, 'number', num);
end $$;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.check_discount(text) to anon, authenticated;

-- product photo storage
insert into storage.buckets (id, name, public) values ('products','products', true) on conflict (id) do nothing;
drop policy if exists "public read product images" on storage.objects;
create policy "public read product images" on storage.objects for select using (bucket_id = 'products');
drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects for insert to authenticated with check (bucket_id = 'products' and public.is_admin());
drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects for delete to authenticated using (bucket_id = 'products' and public.is_admin());

insert into settings(id, data) values ('store', '{"name":"Perfect Silhouette","email":"info@perfect-silhouette.com","phone":"661-404-7417","shipFlat":8,"freeOver":100,"currency":"USD","announcement":"Free shipping on orders over $100."}') on conflict (id) do nothing;
