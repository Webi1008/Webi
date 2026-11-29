-- Webi multi-admin roles and secure admin-management RPCs.
-- The first Super Admin is bootstrapped to the existing owner account below.
begin;

alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles
  add constraint user_roles_role_check
  check (role in ('customer', 'admin', 'super_admin'));

create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select ur.role
  from public.user_roles ur
  where ur.user_id = (select auth.uid())
  limit 1;
$$;
revoke all on function public.get_my_role() from public, anon;
grant execute on function public.get_my_role() to authenticated;

create or replace function public.webi_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('admin', 'super_admin')
  );
$$;
revoke all on function public.webi_is_admin() from public, anon;
grant execute on function public.webi_is_admin() to authenticated;

grant insert, update, delete on public.products to authenticated;
grant usage, select on sequence public.products_id_seq to authenticated;

drop policy if exists products_admin_insert on public.products;
create policy products_admin_insert on public.products
  for insert to authenticated with check ((select public.webi_is_admin()));
drop policy if exists products_admin_update on public.products;
create policy products_admin_update on public.products
  for update to authenticated using ((select public.webi_is_admin()))
  with check ((select public.webi_is_admin()));
drop policy if exists products_admin_delete on public.products;
create policy products_admin_delete on public.products
  for delete to authenticated using ((select public.webi_is_admin()));

create or replace function public.webi_list_admins()
returns table (user_id uuid, email text, role text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid()) and ur.role = 'super_admin'
  ) then
    raise exception 'Only the Super Admin can manage administrators';
  end if;

  return query
    select au.id, au.email::text, ur.role, au.created_at
    from auth.users au
    join public.user_roles ur on ur.user_id = au.id
    where ur.role in ('admin', 'super_admin')
    order by au.created_at asc;
end;
$$;
revoke all on function public.webi_list_admins() from public, anon;
grant execute on function public.webi_list_admins() to authenticated;

create or replace function public.webi_set_admin_role(target_email text, new_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_user_id uuid;
begin
  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid()) and ur.role = 'super_admin'
  ) then
    raise exception 'Only the Super Admin can manage administrators';
  end if;

  if new_role not in ('admin', 'customer') then
    raise exception 'Role must be admin or customer';
  end if;

  select au.id into target_user_id
  from auth.users au
  where lower(au.email) = lower(trim(target_email))
  limit 1;

  if target_user_id is null then
    raise exception 'No registered Webi account found for that email';
  end if;

  if exists (
    select 1 from public.user_roles ur
    where ur.user_id = target_user_id and ur.role = 'super_admin'
  ) then
    raise exception 'The Super Admin role cannot be changed here';
  end if;

  insert into public.user_roles(user_id, role)
  values (target_user_id, new_role)
  on conflict (user_id) do update set role = excluded.role;
end;
$$;
revoke all on function public.webi_set_admin_role(text, text) from public, anon;
grant execute on function public.webi_set_admin_role(text, text) to authenticated;

-- Bootstrap the existing Webi owner account as the first Super Admin.
update public.user_roles ur
set role = 'super_admin'
from auth.users au
where au.id = ur.user_id
  and lower(au.email) = lower('abhisheknaik440@gmail.com');

do $$
begin
  if not exists (
    select 1 from public.user_roles ur
    join auth.users au on au.id = ur.user_id
    where lower(au.email) = lower('abhisheknaik440@gmail.com')
      and ur.role = 'super_admin'
  ) then
    raise exception 'Could not bootstrap Super Admin: owner account not found. Confirm the owner has completed signup, then run the owner-role update.';
  end if;
end;
$$;

commit;
