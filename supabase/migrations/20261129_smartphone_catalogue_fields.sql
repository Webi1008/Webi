-- Add structured smartphone specifications to the shared product catalogue.
-- Existing product records remain valid; all new fields are optional.
alter table public.products
  add column if not exists catalog_key text,
  add column if not exists rank integer,
  add column if not exists rating numeric(2,1),
  add column if not exists ram integer,
  add column if not exists storage integer,
  add column if not exists battery integer,
  add column if not exists display text,
  add column if not exists processor text,
  add column if not exists camera text,
  add column if not exists front_camera text,
  add column if not exists tag text,
  add column if not exists flags text[] not null default '{}',
  add column if not exists amazon_url text,
  add column if not exists flipkart_url text;

create unique index if not exists products_catalog_key_key
  on public.products (catalog_key);
