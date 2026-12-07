alter table public.membership_applications
  add column if not exists gender text,
  add column if not exists date_of_birth date,
  add column if not exists tsmc_registration_number text,
  add column if not exists working_address text,
  add column if not exists permanent_address text,
  add column if not exists eligibility_confirmed boolean not null default false;

alter table public.membership_applications
  add constraint membership_applications_gender_check
    check (gender is null or gender in ('female','male','prefer_not_to_say')),
  add constraint membership_applications_tsmc_length_check
    check (tsmc_registration_number is null or length(tsmc_registration_number)<=80),
  add constraint membership_applications_addresses_length_check
    check ((working_address is null or length(working_address)<=1000)
      and (permanent_address is null or length(permanent_address)<=1000));

update public.membership_categories
set name=initcap(lower(trim(name))),
    description=case lower(trim(name))
      when 'student' then 'One-time life membership for postgraduate students currently enrolled in MD Pharmacology.'
      when 'academia' then 'One-time life membership for eligible pharmacologists who have completed MD Pharmacology and work in academia.'
      when 'industry' then 'One-time life membership for eligible pharmacologists who have completed MD Pharmacology and work in industry.'
    end,
    eligibility=case lower(trim(name))
      when 'student' then 'Currently enrolled as a postgraduate student in MD Pharmacology.'
      when 'academia' then 'Completed MD Pharmacology and working in an academic institution.'
      when 'industry' then 'Completed MD Pharmacology and working in industry.'
    end,
    fee_minor=200000,
    currency='INR',
    published=true
where lower(trim(name)) in ('student','academia','industry');

insert into public.membership_categories(name,description,eligibility,fee_minor,currency,published)
select seed.name,seed.description,seed.eligibility,200000,'INR',true
from (values
  ('Student','One-time life membership for postgraduate students currently enrolled in MD Pharmacology.','Currently enrolled as a postgraduate student in MD Pharmacology.'),
  ('Academia','One-time life membership for eligible pharmacologists who have completed MD Pharmacology and work in academia.','Completed MD Pharmacology and working in an academic institution.'),
  ('Industry','One-time life membership for eligible pharmacologists who have completed MD Pharmacology and work in industry.','Completed MD Pharmacology and working in industry.')
) as seed(name,description,eligibility)
where not exists (
  select 1 from public.membership_categories existing
  where lower(trim(existing.name))=lower(seed.name)
);

drop function if exists public.create_paid_membership_application(text,text,text,text,text,text,uuid,boolean);

create function public.create_paid_membership_application(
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
    and status in ('received','reviewing','contacted') and payment_status in ('pending','failed','paid')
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
    trim(p_permanent_address),true,p_category_id,now(),'received','pending'
  ) returning id into application_id;

  return jsonb_build_object('application_id',application_id,'amount_minor',selected_category.fee_minor,'currency',trim(selected_category.currency),'category_name',selected_category.name,'existing',false);
end;
$$;

revoke all on function public.create_paid_membership_application(text,text,text,text,text,uuid,boolean,text,date,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.create_paid_membership_application(text,text,text,text,text,uuid,boolean,text,date,text,text,text,boolean) to service_role;
