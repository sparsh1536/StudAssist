-- Applied to Supabase project hljfcwmuugxadbfdnnet.
create extension if not exists pgcrypto with schema extensions;
alter table public.orders add column if not exists access_token_hash text;
alter table public.orders add column if not exists last_status_note text;
create table if not exists public.order_intake_limits (phone text not null, created_at timestamptz not null default now());
alter table public.order_intake_limits enable row level security;

drop policy if exists "admin_users_select_self" on public.admin_users;
create policy "admin_users_select_self" on public.admin_users for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists "service_catalog_public_read" on public.service_catalog;
create policy "service_catalog_public_read" on public.service_catalog for select to anon, authenticated using (is_active=true);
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

create or replace function public.create_student_order(p_student_name text,p_student_phone text,p_student_identifier text,p_service_code text,p_subject text,p_topic text,p_deadline date,p_instructions text)
returns table(public_id text,access_token text,total_amount_paise integer,advance_amount_paise integer,balance_amount_paise integer)
language plpgsql security definer set search_path=''
as $$
declare v_service public.service_catalog%rowtype; v_token text; v_active integer; v_recent integer; v_order public.orders%rowtype;
begin
 if length(trim(coalesce(p_student_name,''))) not between 2 and 100 or p_student_phone !~ '^[6-9][0-9]{9}$'
 or length(trim(coalesce(p_subject,''))) not between 2 and 100 or length(trim(coalesce(p_topic,''))) not between 3 and 240
 or p_deadline is null or p_deadline < current_date or p_deadline > current_date+365
 or length(coalesce(p_instructions,''))>1500 or length(coalesce(p_student_identifier,''))>80
 then raise exception 'Please check the order details.' using errcode='22023'; end if;
 select * into v_service from public.service_catalog where service_code=p_service_code and is_active=true;
 if not found then raise exception 'Selected service is unavailable.' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtext('studassist_active_order_capacity'));
 select count(*) into v_active from public.orders where status in ('awaiting_advance','in_progress','ready_for_delivery');
 if v_active>=5 then raise exception 'All order slots are currently occupied.' using errcode='P0001'; end if;
 delete from public.order_intake_limits where created_at<now()-interval '1 hour';
 select count(*) into v_recent from public.order_intake_limits where phone=p_student_phone and created_at>now()-interval '1 hour';
 if v_recent>=3 then raise exception 'Too many requests. Please try again later.' using errcode='P0001'; end if;
 insert into public.order_intake_limits(phone) values(p_student_phone);
 v_token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into public.orders(student_name,student_phone,student_identifier,service_code,subject,topic,deadline,instructions,total_amount_paise,advance_amount_paise,balance_amount_paise,access_token_hash)
 values(trim(p_student_name),p_student_phone,nullif(trim(coalesce(p_student_identifier,'')),''),v_service.service_code,trim(p_subject),trim(p_topic),p_deadline,nullif(trim(coalesce(p_instructions,'')),''),
 v_service.price_inr*100,least(v_service.booking_advance_inr,v_service.price_inr)*100,(v_service.price_inr-least(v_service.booking_advance_inr,v_service.price_inr))*100,
 encode(extensions.digest(v_token,'sha256'),'hex')) returning * into v_order;
 return query select v_order.public_id,v_token,v_order.total_amount_paise,v_order.advance_amount_paise,v_order.balance_amount_paise;
end $$;
revoke all on function public.create_student_order(text,text,text,text,text,text,date,text) from public;
grant execute on function public.create_student_order(text,text,text,text,text,text,date,text) to anon,authenticated;

create or replace function public.track_student_order(p_public_id text,p_access_token text)
returns table(public_id text,service_code text,subject text,topic text,deadline date,status text,last_status_note text,created_at timestamptz,total_amount_paise integer,advance_amount_paise integer,balance_amount_paise integer,paid_amount_paise integer)
language sql security definer set search_path=''
as $$
 select o.public_id,o.service_code,o.subject,o.topic,o.deadline,o.status,o.last_status_note,o.created_at,o.total_amount_paise,o.advance_amount_paise,o.balance_amount_paise,
 coalesce((select sum(p.amount_paise) from public.payments p where p.order_id=o.id and p.status='succeeded'),0)::integer
 from public.orders o where o.public_id=p_public_id and o.access_token_hash=encode(extensions.digest(coalesce(p_access_token,''),'sha256'),'hex') limit 1;
$$;
revoke all on function public.track_student_order(text,text) from public;
grant execute on function public.track_student_order(text,text) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('studassist-private','studassist-private',false,20971520,array['application/pdf','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/msword'])
on conflict(id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "studassist_admin_storage_select" on storage.objects;
create policy "studassist_admin_storage_select" on storage.objects for select to authenticated using(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop policy if exists "studassist_admin_storage_insert" on storage.objects;
create policy "studassist_admin_storage_insert" on storage.objects for insert to authenticated with check(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop policy if exists "studassist_admin_storage_update" on storage.objects;
create policy "studassist_admin_storage_update" on storage.objects for update to authenticated using(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2')) with check(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
drop policy if exists "studassist_admin_storage_delete" on storage.objects;
create policy "studassist_admin_storage_delete" on storage.objects for delete to authenticated using(bucket_id='studassist-private' and exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()) and a.is_active=true and (select auth.jwt()->>'aal')='aal2'));
