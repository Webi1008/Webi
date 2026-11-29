-- Webi saved data tables. Run in Supabase Dashboard > SQL Editor.
create table if not exists public.webi_wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id integer not null,
  product_name text not null,
  product_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint webi_wishlist_user_product_unique unique (user_id, product_id)
);
create table if not exists public.webi_saved_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  products jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.webi_wishlist enable row level security;
alter table public.webi_saved_comparisons enable row level security;
drop policy if exists "Users manage their own wishlist" on public.webi_wishlist;
create policy "Users manage their own wishlist" on public.webi_wishlist for all to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage their own saved comparisons" on public.webi_saved_comparisons;
create policy "Users manage their own saved comparisons" on public.webi_saved_comparisons for all to authenticated
using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists webi_wishlist_user_created_idx on public.webi_wishlist (user_id, created_at desc);
create index if not exists webi_saved_comparisons_user_created_idx on public.webi_saved_comparisons (user_id, created_at desc);

grant select, insert, delete on public.webi_wishlist, public.webi_saved_comparisons to authenticated;
