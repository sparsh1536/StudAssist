-- Admin membership is readable only by the authenticated user whose UUID matches the row.
-- No client-side role claim is trusted; the server checks this row on every admin page request.
drop policy if exists "admin_users_select_self" on public.admin_users;
create policy "admin_users_select_self"
on public.admin_users
for select
to authenticated
using (user_id = (select auth.uid()));

-- Admin membership is provisioned only through trusted database/admin operations.
-- No INSERT, UPDATE, or DELETE policy is granted to browser roles.

-- This maintenance helper must not be callable through the public Data API.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
