-- Amazing Store: Supabase Database, Row Level Security, Storage, and Order RPC
-- Safe to run once via `supabase db push` or paste into the Supabase SQL Editor.

-- 1. Sequence for human-friendly order numbers (ORD-0001, ORD-0002, ...)
create sequence if not exists public.order_number_seq
  as bigint
  start with 1
  increment by 1
  minvalue 1;

-- 2. Tables
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  slug text not null unique check (
    slug = lower(btrim(slug)) and char_length(slug) between 1 and 100
  ),
  description text not null default '',
  image_url text not null default '',
  image_path text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  slug text not null unique check (
    slug = lower(btrim(slug)) and char_length(slug) between 1 and 100
  ),
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  image_url text not null default '',
  image_path text not null default '',
  in_stock boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'ORD-' || lpad(nextval('public.order_number_seq')::text, 4, '0')
  ),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 100),
  customer_phone text not null check (char_length(btrim(customer_phone)) between 6 and 20),
  customer_address text not null check (char_length(btrim(customer_address)) between 5 and 300),
  note text not null default '',
  total_amount numeric(10, 2) not null check (total_amount >= 0),
  status text not null default 'Pending' check (status in ('Pending', 'Completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 50)
);

-- 3. Indexes
create index if not exists categories_active_name_idx
  on public.categories (is_active, name);

create index if not exists products_category_active_idx
  on public.products (category_id, is_active, created_at desc);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

create index if not exists order_items_order_id_idx
  on public.order_items (order_id);

create index if not exists order_items_product_id_idx
  on public.order_items (product_id);

-- 4. Enable Row Level Security on every table
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- 5. Least-privilege Postgres grants (Data API roles need explicit grants)
revoke all on table public.admins from public, anon, authenticated;
revoke all on table public.categories from public, anon, authenticated;
revoke all on table public.products from public, anon, authenticated;
revoke all on table public.orders from public, anon, authenticated;
revoke all on table public.order_items from public, anon, authenticated;
revoke all on sequence public.order_number_seq from public, anon, authenticated;

grant select on table public.admins to authenticated;
grant all on table public.admins to service_role;

grant select on table public.categories to anon, authenticated;
grant insert, update, delete on table public.categories to authenticated;
grant all on table public.categories to service_role;

grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;
grant all on table public.products to service_role;

grant select, update on table public.orders to authenticated;
grant all on table public.orders to service_role;

grant select on table public.order_items to authenticated;
grant all on table public.order_items to service_role;

grant usage, select on sequence public.order_number_seq to service_role;

-- 6. Row Level Security Policies

-- Admins: signed-in users can only read their own row in admins (no self-signup/writes)
drop policy if exists "admins_select_own" on public.admins;
create policy "admins_select_own"
  on public.admins
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Categories: visitors see active categories; admin sees and manages all
drop policy if exists "categories_anon_read" on public.categories;
create policy "categories_anon_read"
  on public.categories
  for select
  to anon
  using (is_active = true);

drop policy if exists "categories_auth_read" on public.categories;
create policy "categories_auth_read"
  on public.categories
  for select
  to authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "categories_admin_insert" on public.categories;
create policy "categories_admin_insert"
  on public.categories
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "categories_admin_update" on public.categories;
create policy "categories_admin_update"
  on public.categories
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "categories_admin_delete" on public.categories;
create policy "categories_admin_delete"
  on public.categories
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

-- Products: visitors see active products inside active categories; admin manages all
drop policy if exists "products_anon_read" on public.products;
create policy "products_anon_read"
  on public.products
  for select
  to anon
  using (
    is_active = true
    and exists (
      select 1
      from public.categories c
      where c.id = products.category_id and c.is_active = true
    )
  );

drop policy if exists "products_auth_read" on public.products;
create policy "products_auth_read"
  on public.products
  for select
  to authenticated
  using (
    (
      is_active = true
      and exists (
        select 1
        from public.categories c
        where c.id = products.category_id and c.is_active = true
      )
    )
    or exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

-- Orders: only admin can read and update status (no public reads or writes)
drop policy if exists "orders_admin_select" on public.orders;
create policy "orders_admin_select"
  on public.orders
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders
  for update
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

-- Order Items: only admin can read
drop policy if exists "order_items_admin_select" on public.order_items;
create policy "order_items_admin_select"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

-- 7. Atomic Order Creation Function (reads prices from products table, server-only)
create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_note text,
  p_items jsonb
)
returns table (
  order_id uuid,
  order_number text,
  total_amount numeric
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_customer_phone, ''));
  v_address text := btrim(coalesce(p_customer_address, ''));
  v_note text := btrim(coalesce(p_note, ''));
  v_total numeric(10, 2) := 0;
  v_validated_items jsonb := '[]'::jsonb;
  v_order_id uuid;
  v_order_number text;
  v_item record;
  v_product record;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Please enter a valid full name (2-100 characters)';
  end if;

  if char_length(v_phone) < 6 or char_length(v_phone) > 20 then
    raise exception 'Please enter a valid phone number';
  end if;

  if char_length(v_address) < 5 or char_length(v_address) > 300 then
    raise exception 'Please enter a valid delivery address';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must include at least one product';
  end if;

  for v_item in
    select
      (elem->>'product_id')::uuid as product_id,
      sum((elem->>'quantity')::integer)::integer as quantity,
      min((elem->>'quantity')::integer)::integer as min_qty
    from jsonb_array_elements(p_items) as elem
    group by (elem->>'product_id')::uuid
  loop
    if v_item.min_qty < 1 or v_item.quantity < 1 or v_item.quantity > 50 then
      raise exception 'Quantity per product must be between 1 and 50';
    end if;

    select
      p.id,
      p.name,
      p.price,
      p.in_stock,
      p.is_active,
      c.is_active as category_active
    into v_product
    from public.products p
    join public.categories c on c.id = p.category_id
    where p.id = v_item.product_id
    for share of p;

    if not found then
      raise exception 'One or more products no longer exist';
    end if;

    if not v_product.is_active or not v_product.category_active then
      raise exception 'Product "%" is not available', v_product.name;
    end if;

    if not v_product.in_stock then
      raise exception 'Product "%" is currently out of stock', v_product.name;
    end if;

    v_total := v_total + (v_product.price * v_item.quantity);
    v_validated_items := v_validated_items || jsonb_build_array(
      jsonb_build_object(
        'product_id', v_product.id,
        'product_name', v_product.name,
        'unit_price', v_product.price,
        'quantity', v_item.quantity
      )
    );
  end loop;

  insert into public.orders (
    customer_name,
    customer_phone,
    customer_address,
    note,
    total_amount
  )
  values (
    v_name,
    v_phone,
    v_address,
    v_note,
    v_total
  )
  returning id, public.orders.order_number into v_order_id, v_order_number;

  insert into public.order_items (
    order_id,
    product_id,
    product_name,
    unit_price,
    quantity
  )
  select
    v_order_id,
    x.product_id,
    x.product_name,
    x.unit_price,
    x.quantity
  from jsonb_to_recordset(v_validated_items) as x(
    product_id uuid,
    product_name text,
    unit_price numeric(10, 2),
    quantity integer
  );

  return query select v_order_id, v_order_number, v_total;
end;
$$;

revoke all on function public.create_order(text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, jsonb)
  to service_role;

-- 8. Storage bucket for product & category images (public read, admin upload/delete)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admins a where a.user_id = (select auth.uid())
    )
  );
