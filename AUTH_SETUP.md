# Webi Supabase authentication setup

This branch adds a starter authentication flow while leaving the existing comparison page untouched.

## 1. Configure Supabase
1. Create a project at https://supabase.com/dashboard.
2. In Project Settings > API, copy the Project URL and publishable key.
3. Replace the two placeholders in `js/supabase-client.js`.
4. Never put a Supabase secret key or legacy service_role key in this public repository.

## 2. Create the database
Open Supabase SQL Editor and run `supabase/schema.sql`. This creates the authentication tables, role policies, and the exact `webi_wishlist` / `webi_saved_comparisons` tables used by the website. The separate `supabase/saved-items.sql` is retained as a standalone migration for existing projects; do not run it unless you need to apply only the saved-items tables.

## 3. Configure Authentication URLs
In Authentication > URL Configuration set:
- Site URL: `https://webi1008.github.io/Webi/`
- Redirect URLs: `https://webi1008.github.io/Webi/login.html` and `https://webi1008.github.io/Webi/reset-password.html`

## 4. Create the first administrator
1. Register your account at `https://webi1008.github.io/Webi/register.html`.
2. Confirm your email if email confirmation is enabled.
3. In SQL Editor run this query after replacing the email:

```sql
update public.user_roles set role='admin'
where user_id=(select id from auth.users where email='YOUR_ADMIN_EMAIL');
```

Public sign-up always assigns the customer role. Do not expose role assignment in the browser.

## 5. Test
- Register a customer and confirm the email.
- Sign in; customer should reach account.html.
- Open admin.html as a customer; it should redirect to account.html.
- Promote the trusted owner account with SQL, sign in again, and open admin.html.
- Test password recovery and sign out.

## Scope and production notes
- The comparison page uses the shared Supabase client exposed as `window.webiSupabase` for its existing classic-script handlers.
- Wishlist and saved comparisons are wired to `webi_wishlist` and `webi_saved_comparisons`; row-level security restricts each record to its owner.
- Admin page is protected starter UI; product CRUD and user management are not implemented yet.
- Browser redirects are not the security boundary; database RLS policies enforce access.
- Admin user management must use a server-side Edge Function, never a browser-exposed service key.
- Before public launch configure email templates/SMTP, rate limits, anti-abuse controls, privacy disclosures, and account deletion.
