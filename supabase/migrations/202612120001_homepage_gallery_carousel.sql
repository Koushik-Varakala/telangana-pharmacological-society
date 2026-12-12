alter table public.gallery_images
  add column if not exists homepage_priority smallint
  check (homepage_priority is null or homepage_priority between 1 and 20);

create index if not exists gallery_images_homepage_priority
  on public.gallery_images(homepage_priority)
  where homepage_priority is not null;

insert into public.site_settings(key,value)
values ('homepage_gallery','{"limit":7}'::jsonb)
on conflict (key) do nothing;

drop policy if exists "Public reads homepage gallery setting" on public.site_settings;
create policy "Public reads homepage gallery setting"
  on public.site_settings for select
  using (key='homepage_gallery');

grant select on public.site_settings to anon, authenticated;
