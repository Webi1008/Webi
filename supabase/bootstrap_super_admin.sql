-- Run this AFTER 20261129_multi_admin_roles.sql.
-- Replace the email below with the exact email used for your Webi signup.
-- This grants Super Admin to that already-registered account only.
do $$
declare
  owner_user_id uuid;
begin
  select id into owner_user_id
  from auth.users
  where lower(email) = lower('REPLACE_WITH_YOUR_REGISTERED_WEBI_EMAIL')
  limit 1;

  if owner_user_id is null then
    raise exception 'No registered Webi account found for that email. Replace the placeholder with the exact verified signup email.';
  end if;

  insert into public.user_roles(user_id, role)
  values (owner_user_id, 'super_admin')
  on conflict (user_id) do update set role = 'super_admin';
end;
$$;
