insert into public.site_settings(key,value)
values ('homepage_gallery','{"limit":7,"album_id":null}'::jsonb)
on conflict (key) do nothing;

update public.site_settings
set value=coalesce(value,'{}'::jsonb) || '{"album_id":null}'::jsonb
where key='homepage_gallery'
  and not (coalesce(value,'{}'::jsonb) ? 'album_id');
