create or replace function public.track_student_order_by_verified_phone(p_public_id text)
returns table(public_id text,service_code text,subject text,topic text,deadline date,status text,last_status_note text,created_at timestamptz,total_amount_paise integer,advance_amount_paise integer,balance_amount_paise integer,paid_amount_paise integer)
language plpgsql security definer set search_path=''
as $$
declare v_phone text;
begin
  select regexp_replace(u.phone, '^\\+91', '') into v_phone
  from auth.users u
  where u.id = (select auth.uid()) and u.phone_confirmed_at is not null;
  if v_phone is null then raise exception 'Verified phone authentication required.' using errcode='42501'; end if;
  return query
  select o.public_id,o.service_code,o.subject,o.topic,o.deadline,o.status,o.last_status_note,o.created_at,
    o.total_amount_paise,o.advance_amount_paise,o.balance_amount_paise,
    coalesce((select sum(p.amount_paise) from public.payments p where p.order_id=o.id and p.status='succeeded'),0)::integer
  from public.orders o where o.public_id=upper(trim(p_public_id)) and o.student_phone=v_phone limit 1;
end $$;
revoke all on function public.track_student_order_by_verified_phone(text) from public;
grant execute on function public.track_student_order_by_verified_phone(text) to authenticated;
