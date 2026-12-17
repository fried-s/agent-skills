create table customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
);

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  stock integer not null default 0 check (stock >= 0)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers (id),
  status text not null default 'new' check (status in ('new', 'paid', 'shipped')),
  created_at timestamptz not null default now()
);

-- Price per line not stored: products.price_cents as the only source
create table order_lines (
  order_id uuid not null references orders (id),
  product_id uuid not null references products (id),
  quantity integer not null check (quantity > 0),
  primary key (order_id, product_id)
);
