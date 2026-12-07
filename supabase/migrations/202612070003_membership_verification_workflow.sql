alter table public.membership_applications
  drop constraint if exists membership_applications_status_check;

update public.membership_applications
set status=case when status='verified' then 'verified' else 'unverified' end;

alter table public.membership_applications
  alter column status set default 'unverified',
  add constraint membership_applications_status_check
    check (status in ('unverified','verified')),
  add column if not exists verified_at timestamptz,
  add column if not exists verified_by uuid references auth.users(id) on delete set null,
  add column if not exists verification_email_submitted_at timestamptz,
  add column if not exists payment_status_updated_at timestamptz,
  add column if not exists payment_status_updated_by uuid references auth.users(id) on delete set null;

update public.membership_applications
set verified_at=coalesce(verified_at,created_at)
where status='verified' and verified_at is null;

drop policy if exists "Public submits membership enquiry" on public.membership_applications;
drop policy if exists "Public submits free membership enquiry" on public.membership_applications;
drop policy if exists "Public submits free membership application" on public.membership_applications;
create policy "Public submits free membership application" on public.membership_applications
  for insert to anon,authenticated
  with check (status='unverified' and payment_status='not_started');

create or replace function public.create_paid_membership_application(
  p_full_name text,
  p_email text,
  p_phone text,
  p_designation text,
  p_institution text,
  p_category_id uuid,
  p_consent boolean,
  p_gender text,
  p_date_of_birth date,
  p_tsmc_registration_number text,
  p_working_address text,
  p_permanent_address text,
  p_eligibility_confirmed boolean
) returns jsonb
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  selected_category public.membership_categories%rowtype;
  existing_application public.membership_applications%rowtype;
  application_id uuid;
begin
  if coalesce(p_consent,false) is not true or coalesce(p_eligibility_confirmed,false) is not true then
    raise exception using errcode='22023', message='Consent and eligibility confirmation are required.';
  end if;
  if length(trim(coalesce(p_full_name,''))) not between 1 and 120
     or length(trim(coalesce(p_email,''))) not between 3 and 254
     or trim(p_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or length(trim(coalesce(p_phone,''))) not between 8 and 24
     or trim(p_phone) !~ '^[+0-9][0-9[:space:]()-]{7,19}$'
     or length(trim(coalesce(p_designation,''))) not between 1 and 120
     or length(trim(coalesce(p_institution,''))) not between 1 and 180
     or coalesce(p_gender,'') not in ('female','male','prefer_not_to_say')
     or p_date_of_birth is null or p_date_of_birth<date '1900-01-01' or p_date_of_birth>current_date
     or length(trim(coalesce(p_tsmc_registration_number,'')))>80
     or length(trim(coalesce(p_working_address,''))) not between 8 and 1000
     or length(trim(coalesce(p_permanent_address,''))) not between 8 and 1000 then
    raise exception using errcode='22023', message='Please check the application details.';
  end if;

  select * into selected_category
  from public.membership_categories
  where id=p_category_id and published
  for update;
  if not found then
    raise exception using errcode='P0001', message='Please select a current membership category.';
  end if;
  if lower(trim(selected_category.name)) not in ('student','academia','industry') then
    raise exception using errcode='P0001', message='Please select a current membership category.';
  end if;
  if lower(trim(selected_category.name))<>'student' and length(trim(coalesce(p_tsmc_registration_number,''))) not between 3 and 80 then
    raise exception using errcode='22023', message='A valid TSMC registration number is required for this category.';
  end if;
  if selected_category.fee_minor is null or selected_category.fee_minor<100 then
    raise exception using errcode='P0001', message='This membership category does not have an approved payable fee.';
  end if;
  if trim(selected_category.currency)<>'INR' then
    raise exception using errcode='P0001', message='Online membership payment is currently configured for INR fees only.';
  end if;

  select * into existing_application
  from public.membership_applications
  where lower(email)=lower(trim(p_email)) and category_id=p_category_id
    and lower(full_name)=lower(trim(p_full_name)) and trim(phone)=trim(p_phone)
    and status in ('unverified','verified') and payment_status in ('pending','failed','paid')
  order by created_at desc limit 1;
  if found then
    return jsonb_build_object('application_id',existing_application.id,'amount_minor',selected_category.fee_minor,'currency',trim(selected_category.currency),'category_name',selected_category.name,'existing',true);
  end if;

  insert into public.membership_applications(
    full_name,email,phone,gender,date_of_birth,designation,institution,tsmc_registration_number,
    working_address,permanent_address,eligibility_confirmed,category_id,consent_at,status,payment_status
  ) values (
    upper(trim(p_full_name)),lower(trim(p_email)),trim(p_phone),p_gender,p_date_of_birth,trim(p_designation),
    trim(p_institution),nullif(trim(coalesce(p_tsmc_registration_number,'')),''),trim(p_working_address),
    trim(p_permanent_address),true,p_category_id,now(),'unverified','pending'
  ) returning id into application_id;

  return jsonb_build_object('application_id',application_id,'amount_minor',selected_category.fee_minor,'currency',trim(selected_category.currency),'category_name',selected_category.name,'existing',false);
end;
$$;

revoke all on function public.create_paid_membership_application(text,text,text,text,text,uuid,boolean,text,date,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.create_paid_membership_application(text,text,text,text,text,uuid,boolean,text,date,text,text,text,boolean) to service_role;
