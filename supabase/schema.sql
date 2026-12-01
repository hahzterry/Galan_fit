-- ============================================================
-- NO BRIM HAT
-- E-commerce Database Schema
-- Handcrafted by the Wizard of Hahz
-- Atlanta, Georgia, USA
-- https://nobrimhat.com
-- ============================================================
--
-- Database includes:
--   Products and inventory
--   Customer profiles
--   Customer orders
--   Order line items
--   Stripe payment confirmation
--   Administrator permissions
--
-- Currency:
--   All monetary values are stored as integer USD cents.
--   Example: $88.00 = 8800
--   Example: $333.00 = 33300
--
-- Security model:
--   Row Level Security is enabled on every table.
--
--   Anonymous and authenticated users can read the catalog.
--   Authenticated customers can read their own orders.
--
--   Database writes are handled by the Astro server using
--   the service_role key after validating permissions.
--
--   Administrator permissions are stored in:
--   auth.users.raw_app_meta_data
--
--   The administrator role uses:
--   {"rol": "admin"}
--
--   Existing Spanish database identifiers are intentionally
--   preserved for compatibility with the Astro application.
--
-- ============================================================

begin;

-- ============================================================
-- 1. PRODUCTS AND INVENTORY
-- ============================================================

create table public.productos (
  sku integer primary key,

  precio_cent integer not null
    check (precio_cent between 0 and 1000000),

  -- NULL means inventory is not tracked.
  stock integer
    check (
      stock is null
      or stock between 0 and 100000
    ),

  activo boolean not null default true,

  actualizado timestamptz not null default now()
);

comment on table public.productos is
  'No Brim Hat product pricing and inventory.';

comment on column public.productos.sku is
  'Internal product SKU used by the Astro shopping cart.';

comment on column public.productos.precio_cent is
  'Product price in USD cents.';

comment on column public.productos.stock is
  'Available inventory. NULL means inventory is not tracked.';

comment on column public.productos.activo is
  'Whether the product is available for purchase.';

comment on column public.productos.actualizado is
  'Date and time the product was last updated.';


-- ============================================================
-- 2. CUSTOMER PROFILES
-- ============================================================
--
-- Customer information is synchronized from Supabase Auth.
--
-- The admin column is informational only.
-- Actual administrator permissions are validated against
-- auth.users.raw_app_meta_data.
--
-- ============================================================

create table public.perfiles (
  id uuid primary key
    references auth.users (id)
    on delete cascade,

  email text not null,

  nombre text not null default '',

  admin boolean not null default false,

  creado timestamptz not null default now()
);

comment on table public.perfiles is
  'No Brim Hat customer profiles synchronized with Supabase Auth.';

comment on column public.perfiles.nombre is
  'Customer full name.';

comment on column public.perfiles.admin is
  'Informational administrator indicator.';

comment on column public.perfiles.creado is
  'Customer account creation date.';


-- ============================================================
-- 3. CUSTOMER ORDERS
-- ============================================================

create table public.pedidos (
  id bigint generated always as identity primary key,

  -- Preserve accounting records if a customer deletes
  -- their account.

  usuario_id uuid
    references public.perfiles (id)
    on delete set null,

  email text not null,

  -- Internal status values are preserved for compatibility.
  --
  -- pendiente = Pending
  -- pagado = Paid
  -- enviado = Shipped
  -- entregado = Delivered
  -- cancelado = Canceled

  estado text not null default 'pendiente'
    check (
      estado in (
        'pendiente',
        'pagado',
        'enviado',
        'entregado',
        'cancelado'
      )
    ),

  subtotal_cent integer not null
    check (subtotal_cent >= 0),

  envio_cent integer not null
    check (envio_cent >= 0),

  total_cent integer not null
    check (
      total_cent = subtotal_cent + envio_cent
    ),

  stripe_sesion text unique,

  envio_nombre text,

  envio_direccion text,

  creado timestamptz not null default now(),

  pagado timestamptz,

  actualizado timestamptz not null default now()
);

create index pedidos_usuario
  on public.pedidos (usuario_id);

create index pedidos_estado
  on public.pedidos (estado);

comment on table public.pedidos is
  'No Brim Hat customer orders and Stripe payment records.';

comment on column public.pedidos.estado is
  'Internal order status used by the Astro application.';

comment on column public.pedidos.subtotal_cent is
  'Order subtotal in USD cents.';

comment on column public.pedidos.envio_cent is
  'Shipping cost in USD cents.';

comment on column public.pedidos.total_cent is
  'Total order amount in USD cents.';

comment on column public.pedidos.stripe_sesion is
  'Stripe Checkout Session ID.';

comment on column public.pedidos.envio_nombre is
  'Shipping recipient name.';

comment on column public.pedidos.envio_direccion is
  'Customer shipping address.';

comment on column public.pedidos.pagado is
  'Date and time payment was confirmed.';


-- ============================================================
-- 4. ORDER LINE ITEMS
-- ============================================================

create table public.lineas (
  id bigint generated always as identity primary key,

  pedido_id bigint not null
    references public.pedidos (id)
    on delete cascade,

  sku integer not null,

  nombre text not null,

  formato text not null,

  unidades integer not null
    check (unidades between 1 and 99),

  precio_cent integer not null
    check (precio_cent >= 0)
);

create index lineas_pedido
  on public.lineas (pedido_id);

comment on table public.lineas is
  'Individual products purchased within a customer order.';

comment on column public.lineas.nombre is
  'Product name at the time of purchase.';

comment on column public.lineas.formato is
  'Product variation or selected option.';

comment on column public.lineas.unidades is
  'Quantity purchased.';

comment on column public.lineas.precio_cent is
  'Unit price in USD cents at the time of purchase.';


-- ============================================================
-- 5. ROW LEVEL SECURITY
-- ============================================================

alter table public.productos
  enable row level security;

alter table public.perfiles
  enable row level security;

alter table public.pedidos
  enable row level security;

alter table public.lineas
  enable row level security;


-- ============================================================
-- 6. DATABASE PERMISSIONS
-- ============================================================
--
-- Anonymous and authenticated users cannot directly
-- insert, update, delete, or truncate store records.
--
-- Database writes are performed by the trusted server.
--
-- ============================================================

revoke all on
  public.productos,
  public.perfiles,
  public.pedidos,
  public.lineas
from anon, authenticated;

grant select on public.productos
  to anon, authenticated;

grant select on
  public.pedidos,
  public.lineas
to authenticated;

grant select, insert, update, delete on
  public.productos,
  public.perfiles,
  public.pedidos,
  public.lineas
to service_role;

grant usage, select on sequence
  public.pedidos_id_seq,
  public.lineas_id_seq
to service_role;


-- ============================================================
-- 7. SECURITY POLICIES
-- ============================================================

-- Allow customers and visitors to read the product catalog.

create policy "Public product catalog"
  on public.productos
  for select
  to anon, authenticated
  using (true);


-- Customers can only view their own orders.

create policy "Customers can view their own orders"
  on public.pedidos
  for select
  to authenticated
  using (
    (select auth.uid()) = usuario_id
  );


-- Customers can only view products within their own orders.

create policy "Customers can view their own order items"
  on public.lineas
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.pedidos p
      where p.id = lineas.pedido_id
        and p.usuario_id = (select auth.uid())
    )
  );

-- Customer profiles have no public access policies.
-- They are accessed by the trusted server using service_role.


-- ============================================================
-- 8. AUTOMATIC CUSTOMER PROFILE SYNCHRONIZATION
-- ============================================================
--
-- Creates or updates a customer profile whenever a
-- Supabase Auth account is created or updated.
--
-- ============================================================

create function public.sincronizar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin

  insert into public.perfiles (
    id,
    email,
    nombre,
    admin
  )
  values (
    new.id,

    coalesce(new.email, ''),

    left(
      coalesce(
        new.raw_user_meta_data ->> 'nombre',
        ''
      ),
      100
    ),

    coalesce(
      new.raw_app_meta_data ->> 'rol',
      ''
    ) = 'admin'
  )

  on conflict (id)
  do update set
    email = excluded.email,
    nombre = excluded.nombre,
    admin = excluded.admin;

  return new;

end;
$$;


-- Automatically synchronize new and updated users.

create trigger al_crear_o_cambiar_usuario
  after insert or update of
    email,
    raw_user_meta_data,
    raw_app_meta_data
  on auth.users
  for each row
  execute function public.sincronizar_perfil();


-- Synchronize customer accounts that already exist.

insert into public.perfiles (
  id,
  email,
  nombre,
  admin
)
select
  id,

  coalesce(email, ''),

  left(
    coalesce(
      raw_user_meta_data ->> 'nombre',
      ''
    ),
    100
  ),

  coalesce(
    raw_app_meta_data ->> 'rol',
    ''
  ) = 'admin'

from auth.users

on conflict (id) do nothing;


-- ============================================================
-- 9. CREATE CUSTOMER ORDER
-- ============================================================
--
-- Creates a pending order and its line items atomically.
--
-- All prices must be calculated by the trusted Astro server
-- using the product database, never by trusting prices
-- submitted by the customer's browser.
--
-- ============================================================

create function public.crear_pedido(
  p_usuario uuid,
  p_email text,
  p_subtotal integer,
  p_envio integer,
  p_lineas jsonb
)
returns bigint
language plpgsql
set search_path = ''
as $$
declare

  v_id bigint;

begin

  insert into public.pedidos (
    usuario_id,
    email,
    subtotal_cent,
    envio_cent,
    total_cent
  )

  values (
    p_usuario,
    p_email,
    p_subtotal,
    p_envio,
    p_subtotal + p_envio
  )

  returning id into v_id;


  insert into public.lineas (
    pedido_id,
    sku,
    nombre,
    formato,
    unidades,
    precio_cent
  )

  select
    v_id,
    l.sku,
    l.nombre,
    l.formato,
    l.unidades,
    l.precio_cent

  from jsonb_to_recordset(p_lineas) as l (
    sku integer,
    nombre text,
    formato text,
    unidades integer,
    precio_cent integer
  );


  if not found then

    raise exception 'Order contains no products';

  end if;

  return v_id;

end;
$$;


-- ============================================================
-- 10. STRIPE PAYMENT CONFIRMATION
-- ============================================================
--
-- Marks an order as paid after the trusted server confirms
-- payment with Stripe.
--
-- This operation is idempotent.
--
-- Repeated Stripe webhook deliveries will not deduct
-- inventory more than once for the same order.
--
-- A previously canceled but unpaid order may be marked
-- paid if Stripe successfully receives the payment.
--
-- ============================================================

create function public.confirmar_pago(
  p_sesion text,
  p_nombre text,
  p_direccion text
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare

  v_id bigint;

begin

  update public.pedidos

  set
    estado = 'pagado',

    pagado = now(),

    actualizado = now(),

    envio_nombre = coalesce(
      p_nombre,
      envio_nombre
    ),

    envio_direccion = coalesce(
      p_direccion,
      envio_direccion
    )

  where stripe_sesion = p_sesion

    and estado in (
      'pendiente',
      'cancelado'
    )

    and pagado is null

  returning id into v_id;


  -- Payment has already been processed,
  -- or the Checkout Session does not exist.

  if v_id is null then

    return false;

  end if;


  -- Deduct purchased inventory.
  --
  -- Inventory is deducted after successful payment,
  -- not when the Checkout Session is created.
  --
  -- IMPORTANT:
  -- Concurrent purchases can oversell limited inventory.
  -- Stock reservations should be implemented before
  -- offering strictly one-of-one products at scale.

  update public.productos pr

  set
    stock = greatest(
      pr.stock - l.total,
      0
    ),

    actualizado = now()

  from (
    select
      sku,
      sum(unidades)::integer as total

    from public.lineas

    where pedido_id = v_id

    group by sku
  ) l

  where pr.sku = l.sku

    and pr.stock is not null;


  return true;

end;
$$;


-- ============================================================
-- 11. RESTRICT DATABASE FUNCTIONS
-- ============================================================
--
-- Prevent public API users from directly creating orders
-- or falsely marking orders as paid.
--
-- ============================================================

revoke execute on function
  public.sincronizar_perfil()
from public, anon, authenticated;


revoke execute on function
  public.crear_pedido(
    uuid,
    text,
    integer,
    integer,
    jsonb
  )
from public, anon, authenticated;


revoke execute on function
  public.confirmar_pago(
    text,
    text,
    text
  )
from public, anon, authenticated;


grant execute on function
  public.crear_pedido(
    uuid,
    text,
    integer,
    integer,
    jsonb
  )
to service_role;


grant execute on function
  public.confirmar_pago(
    text,
    text,
    text
  )
to service_role;


-- ============================================================
-- DATABASE INSTALLATION COMPLETE
-- ============================================================

commit;