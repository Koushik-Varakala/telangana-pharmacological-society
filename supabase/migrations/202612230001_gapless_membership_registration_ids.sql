-- Use a transactional counter for TPS membership IDs.
-- Unlike PostgreSQL sequences, this counter rolls back with the transaction,
-- so a failed verification does not consume an ID.
create table if not exists public.membership_registration_counter (
  singleton boolean primary key default true check (singleton),
  last_number bigint not null default 0 check (last_number >= 0)
);

alter table public.membership_registration_counter enable row level security;
revoke all on public.membership_registration_counter from public, anon, authenticated;

insert into public.membership_registration_counter(singleton,last_number)
select true,coalesce(max(substring(membership_id from '^TPS-([0-9]+)$')::bigint),0)
from public.membership_applications
where membership_id ~ '^TPS-[0-9]+$'
on conflict(singleton) do update
set last_number=greatest(public.membership_registration_counter.last_number,excluded.last_number);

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
    update public.membership_registration_counter
    set last_number=last_number+1
    where singleton=true
    returning last_number into next_number;

    if next_number is null then
      raise exception 'Membership registration counter is not initialized.';
    end if;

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

-- Preserve existing IDs, and assign IDs to any verified legacy rows that lack one.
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
    update public.membership_registration_counter
    set last_number=last_number+1
    where singleton=true
    returning last_number into next_number;

    update public.membership_applications
    set membership_id='TPS-'||case when next_number<1000000 then lpad(next_number::text,6,'0') else next_number::text end
    where id=application.id;
  end loop;
end;
$$;

create unique index if not exists membership_applications_membership_id_unique
  on public.membership_applications(membership_id)
  where membership_id is not null;
