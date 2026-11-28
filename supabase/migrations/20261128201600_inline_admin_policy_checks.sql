drop policy if exists "service_catalog_admin_read" on public.service_catalog;
create policy "service_catalog_admin_read" on public.service_catalog for select to authenticated
using (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
do $$
declare t text;
begin
 foreach t in array array['orders','payments','deliverables','audit_logs'] loop
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>''aal'')=''aal2'')) with check (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>''aal'')=''aal2''))',t||'_admin_all',t);
 end loop;
end $$;
drop policy if exists "studassist_admin_storage_select" on storage.objects;
create policy "studassist_admin_storage_select" on storage.objects for select to authenticated using(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop policy if exists "studassist_admin_storage_insert" on storage.objects;
create policy "studassist_admin_storage_insert" on storage.objects for insert to authenticated with check(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop policy if exists "studassist_admin_storage_update" on storage.objects;
create policy "studassist_admin_storage_update" on storage.objects for update to authenticated using(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2')) with check(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop policy if exists "studassist_admin_storage_delete" on storage.objects;
create policy "studassist_admin_storage_delete" on storage.objects for delete to authenticated using(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop function if exists public.is_active_admin();