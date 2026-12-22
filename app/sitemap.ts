import type {MetadataRoute} from 'next';
import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {isKnownTestEvent} from '@/lib/public-readiness';

const siteUrl=process.env.NEXT_PUBLIC_SITE_URL||'https://www.telanganapharmacologicalsociety.com';
const staticPaths=['','/about','/executive-committee','/events','/announcements','/membership','/gallery','/publications','/resources','/contact','/privacy-policy','/terms'];

export const dynamic='force-dynamic';

export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const pages:MetadataRoute.Sitemap=staticPaths.map(path=>({url:new URL(path,siteUrl).toString(),changeFrequency:path===''?'weekly':'monthly',priority:path===''?1:0.65}));
  if(!hasSupabaseConfig())return pages;
  try{
    const db=await createSupabaseServerClient();
    const [events,announcements]=await Promise.all([
      db.from('events').select('slug,updated_at,starts_at,title,event_type,venue').eq('published',true).not('slug','is',null),
      db.from('announcements').select('slug,published_at,title,summary').eq('published',true).not('slug','is',null),
    ]);
    for(const event of events.data||[]){
      if(!event.slug||isKnownTestEvent(event))continue;
      pages.push({url:new URL(`/events/${encodeURIComponent(event.slug)}`,siteUrl).toString(),lastModified:event.updated_at?new Date(event.updated_at):undefined,changeFrequency:'monthly',priority:0.7});
    }
    for(const item of announcements.data||[]){
      if(!item.slug)continue;
      pages.push({url:new URL(`/announcements/${encodeURIComponent(item.slug)}`,siteUrl).toString(),lastModified:item.published_at?new Date(item.published_at):undefined,changeFrequency:'monthly',priority:0.6});
    }
  }catch(error){
    console.error('[Sitemap public content unavailable]',{name:error instanceof Error?error.name:'UnknownError'});
  }
  return pages;
}
