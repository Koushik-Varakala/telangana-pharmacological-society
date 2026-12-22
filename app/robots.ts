import type {MetadataRoute} from 'next';

const siteUrl=process.env.NEXT_PUBLIC_SITE_URL||'https://www.telanganapharmacologicalsociety.com';

export default function robots():MetadataRoute.Robots{
  return {
    rules:[
      {userAgent:'*',allow:'/',disallow:['/admin','/api']},
    ],
    sitemap:new URL('/sitemap.xml',siteUrl).toString(),
    host:siteUrl,
  };
}
