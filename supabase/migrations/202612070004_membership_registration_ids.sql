create sequence if not exists public.membership_registration_id_seq start with 1;

alter table public.membership_applications
  add column if not exists membership_id text;

create or replace function public.assign_membership_registration_id()
returns trigger
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  next_number bigint;
begin
  if new.status='verified' and new.membership_id is null then
    next_number:=nextval('public.membership_registration_id_seq');
    new.membership_id:='TPS-'||case when next_number<1000000 then lpad(next_number::text,6,'0') else next_number::text end;
  end if;
  return new;
end;
$$;

revoke all on function public.assign_membership_registration_id() from public,anon,authenticated;
drop trigger if exists membership_registration_id_on_verify on public.membership_applications;
create trigger membership_registration_id_on_verify
  before insert or update of status on public.membership_applications
  for each row execute function public.assign_membership_registration_id();

do $$
declare
  application record;
  next_number bigint;
begin
  for application in
    select id from public.membership_applications
    where status='verified' and membership_id is null
    order by verified_at nulls last,created_at,id
  loop
    next_number:=nextval('public.membership_registration_id_seq');
    update public.membership_applications
    set membership_id='TPS-'||case when next_number<1000000 then lpad(next_number::text,6,'0') else next_number::text end
    where id=application.id;
  end loop;
end;
$$;

create unique index if not exists membership_applications_membership_id_unique
  on public.membership_applications(membership_id)
  where membership_id is not null;
alter table public.membership_applications
  add constraint membership_applications_membership_id_format_check
  check (membership_id is null or membership_id ~ '^TPS-[0-9]{6,}$');

drop policy if exists "Public submits free membership application" on public.membership_applications;
create policy "Public submits free membership application" on public.membership_applications
  for insert to anon,authenticated
  with check (status='unverified' and payment_status='not_started' and membership_id is null);
