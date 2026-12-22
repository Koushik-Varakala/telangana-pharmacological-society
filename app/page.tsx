import Image from 'next/image';
import Link from 'next/link';
import {SiteFooter,SiteHeader} from '@/components/site-chrome';
import {CommitteeCarousel} from '@/components/committee-carousel';
import {HomeGalleryCarousel,type HomeGallerySlide} from '@/components/home-gallery-carousel';
import {society} from '@/lib/content';
import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {isExpired, todayInSocietyTimezone} from '@/lib/date';
import {isKnownTestEvent,isPastEvent} from '@/lib/public-readiness';

const siteUrl=process.env.NEXT_PUBLIC_SITE_URL||'https://www.telanganapharmacologicalsociety.com';
const organizationSchema={
  '@context':'https://schema.org',
  '@type':'EducationalOrganization',
  name:'Telangana Pharmacological Society',
  url:siteUrl,
  logo:new URL(society.emblem,siteUrl).toString(),
  description:'A professional community for those who study, teach and advance the science of pharmacology and therapeutics across Telangana.',
};

const quickLinks = [
  { label: 'About the Society', href: '#about' },
  { label: 'Aims & objectives', href: '#objectives' },
  { label: 'Events & learning', href: '#events' },
  { label: 'Membership', href: '#membership' },
];

function EmptyCard({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return <article className="empty-card"><span className="eyebrow">{eyebrow}</span><h3>{title}</h3><p>{copy}</p></article>;
}

export const dynamic='force-dynamic';
export default async function Home() {
  let featuredEvents:{id:string;title:string;slug:string;event_type:string;starts_at:string|null}[]=[];
  let featuredPublications:{id:string;title:string;category:string|null;summary:string|null;cover_path:string|null}[]=[];
  let publicationCards:{item:typeof featuredPublications[number];coverUrl:string}[]=[];
  let announcements:{id:string;title:string;slug:string|null;summary:string;image_path:string|null;published_at:string|null;expires_on:string|null}[]=[];
  let announcementCards:{item:typeof announcements[number];imageUrl:string}[]=[];
  let committeeMembers:{id:string;display_name:string;role_title:string;photo_path:string|null}[]=[];
  let committeeCards:{id:string;name:string;role:string;photoUrl:string}[]=[];
  let homeGallerySlides:HomeGallerySlide[]=[];
  if(hasSupabaseConfig()){const db=await createSupabaseServerClient();const [events,publications,news,committee]=await Promise.all([db.from('events').select('id,title,slug,event_type,starts_at,ends_at,venue').eq('published',true).order('starts_at',{ascending:true}),db.from('publications').select('id,title,category,summary,cover_path').eq('published',true).order('published_on',{ascending:false}).limit(3),db.from('announcements').select('id,title,slug,summary,image_path,published_at,expires_on').eq('published',true).order('published_at',{ascending:false}),db.from('committee_members').select('id,display_name,role_title,photo_path').eq('published',true).eq('confirmed',true).order('display_order')]);featuredEvents=(events.data||[]).filter(event=>!isKnownTestEvent(event)&&!isPastEvent(event)).slice(0,3);featuredPublications=publications.data||[];publicationCards=await Promise.all(featuredPublications.map(async item=>{const {data:cover}=item.cover_path?await db.storage.from('society-public-assets').createSignedUrl(item.cover_path,3600):{data:null};return {item,coverUrl:cover?.signedUrl||''}}));announcements=(news.data||[]).filter(item=>!isExpired(item.expires_on,todayInSocietyTimezone())).slice(0,3);announcementCards=await Promise.all(announcements.map(async item=>{const {data:image}=item.image_path?await db.storage.from('society-public-assets').createSignedUrl(item.image_path,3600):{data:null};return {item,imageUrl:image?.signedUrl||''}}));committeeMembers=committee.data||[];committeeCards=await Promise.all(committeeMembers.map(async member=>{const {data:photo}=member.photo_path?await db.storage.from('society-public-assets').createSignedUrl(member.photo_path,3600):{data:null};return {id:member.id,name:member.display_name,role:member.role_title,photoUrl:photo?.signedUrl||''}}))}
  if(hasSupabaseConfig()){
    const db=await createSupabaseServerClient();
    const {data:setting}=await db.from('site_settings').select('value').eq('key','homepage_gallery').maybeSingle();
    const configuredLimit=Number(setting?.value?.limit);
    const galleryLimit=Number.isInteger(configuredLimit)&&configuredLimit>=1&&configuredLimit<=20?configuredLimit:7;
    const homepageAlbumId=typeof setting?.value?.album_id==='string'?setting.value.album_id:'';
    const {data:photos}=homepageAlbumId?await db.from('gallery_images').select('id,file_path,caption,homepage_priority,album:gallery_albums!inner(title,published)').eq('album_id',homepageAlbumId).not('homepage_priority','is',null).eq('album.published',true).order('homepage_priority',{ascending:true}).order('display_order',{ascending:true}).limit(galleryLimit):{data:[]};
    homeGallerySlides=await Promise.all((photos||[]).map(async photo=>{
      const {data:file}=await db.storage.from('society-public-assets').createSignedUrl(photo.file_path,3600);
      const album=Array.isArray(photo.album)?photo.album[0]:photo.album;
      return {id:photo.id,src:file?.signedUrl||'',caption:photo.caption,albumTitle:album?.title||'Society gallery'};
    }));
    homeGallerySlides=homeGallerySlides.filter(photo=>photo.src);
  }
  return <main id="top">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(organizationSchema).replace(/</g,'\\u003c')}}/>
    <SiteHeader/>

    <section className="hero"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="wrap hero-grid"><div className="hero-copy"><span className="kicker"><span className="kicker-dot"/> THE TELANGANA PHARMACOLOGICAL SOCIETY</span><h1>Advancing<br/>Pharmacology<br/><em>Across Telangana.</em></h1><p>A professional community for those who study, teach, and advance the science of pharmacology and therapeutics.</p><div className="hero-actions"><a className="button button-light" href="/about">Discover the Society <span aria-hidden="true">→</span></a><a className="hero-text-link" href="/membership">Membership <span aria-hidden="true">↗</span></a></div><div className="hero-proof"><span>Research & therapeutics</span><span>Education & collaboration</span><span>Rational use of medicines</span></div></div><HomeGalleryCarousel slides={homeGallerySlides}/><div className="hero-caption">SCIENCE&nbsp; / &nbsp;EDUCATION&nbsp; / &nbsp;BETTER HEALTH <span>AN ACADEMIC COMMUNITY</span></div></div></section>

    {committeeCards.length>0&&<CommitteeCarousel members={committeeCards}/>}

    <section className="quick"><div className="wrap quick-inner"><div><span className="eyebrow eyebrow-light">Explore</span><h2>Quick access</h2></div><div className="quick-links">{quickLinks.map(item => <a key={item.label} href={item.href}>{item.label}</a>)}</div></div></section>

    <section className="intro section" id="about"><div className="wrap intro-grid"><div><span className="eyebrow">Who we are</span><h2>A shared commitment to the science of medicines.</h2><div className="intro-identity"><Image src={society.emblem} alt="Telangana Pharmacological Society emblem" width={84} height={84}/><span>{society.name}</span></div></div><div className="intro-text"><p>The Telangana Pharmacological Society brings together people working across pharmacology, therapeutics and health education.</p><p>We aim to support research, strengthen learning and encourage the rational use of medicines through an engaged professional community.</p><a className="text-link" href="#objectives">Our aims & objectives <span aria-hidden="true">→</span></a></div></div><div className="wrap identity-strip"><div><span>01 / PURPOSE</span><strong>Research</strong></div><div><span>02 / PRACTICE</span><strong>Education</strong></div><div><span>03 / OUTCOME</span><strong>Better health</strong></div></div></section>

    <section className="section section-tint" id="events"><div className="wrap"><div className="section-heading"><div><span className="eyebrow">Gather, learn, share</span><h2>Events & announcements</h2></div><Link className="text-link" href="/announcements">All news <span>→</span></Link></div>{announcementCards.length?<div className="home-feature-grid announcement-grid">{announcementCards.map(({item,imageUrl})=><article className="home-feature-card announcement-card" key={item.id}>{imageUrl&&<img src={imageUrl} alt=""/>}<span className="eyebrow">{item.published_at?new Intl.DateTimeFormat('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}).format(new Date(item.published_at)):'Society update'}</span><h3>{item.slug?<Link href={`/announcements/${item.slug}`}>{item.title}</Link>:item.title}</h3>{item.summary&&<p>{item.summary}</p>}</article>)}</div>:<div className="announcement"><div className="announcement-mark"><span>TPS</span><small>Society</small></div><div><span className="eyebrow">Updates from the Society</span><h3>No announcements have been published yet.</h3><p>New Society notices and programme updates will appear here.</p></div></div>}</div></section>

    <section className="section home-editorial"><div className="wrap"><div className="section-heading"><div><span className="eyebrow">On the Society calendar</span><h2>Learn, connect, contribute.</h2></div><Link className="text-link" href="/events">All events <span>→</span></Link></div>{featuredEvents.length?<div className="home-feature-grid">{featuredEvents.map(event=><Link className="home-feature-card" href={`/events/${event.slug}`} key={event.id}><span className="eyebrow">{event.event_type}</span><h3>{event.title}</h3><p>{event.starts_at?new Intl.DateTimeFormat('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}).format(new Date(event.starts_at)):'Date to be announced'}</p><span className="feature-arrow">↗</span></Link>)}</div>:<div className="editorial-empty"><span>01</span><p>No upcoming Society events are listed at the moment. Check the events page for new dates and registration details.</p><Link href="/events">Explore events →</Link></div>}<div className="publication-strip"><div><span className="eyebrow">Ideas & updates</span><h3>Society publications</h3><p>Newsletters, academic updates and Society publications.</p></div>{publicationCards.length?publicationCards.map(({item,coverUrl})=><Link className="publication-mini" href="/publications" key={item.id}>{coverUrl&&<img src={coverUrl} alt=""/>}<span>{item.category||'Publication'}</span><b>{item.title}</b><small>{item.summary}</small></Link>):<div className="publication-mini muted-card"><span>Society publications</span><b>No publications listed yet</b><small>Published newsletters and academic updates will appear here.</small></div>}<Link className="publication-more" href="/publications">Browse publications ↗</Link></div></div></section>

    <section className="section" id="objectives"><div className="wrap objectives-grid"><div><span className="eyebrow">Our purpose</span><h2>Advancing pharmacology through connection.</h2><p className="section-lede">A place for clinicians, educators and researchers to exchange knowledge and strengthen practice.</p></div><div className="objective-list"><div><span>01</span><p>Promote clinical research in pharmacology in accordance with the current health needs of the country.</p></div><div><span>02</span><p>Support education and continuing professional development.</p></div><div><span>03</span><p>Encourage medicine safety and rational use.</p></div></div></div></section>

    <section className="section section-tint" id="learning"><div className="wrap"><div className="section-heading"><div><span className="eyebrow">Learn together</span><h2>Knowledge for better practice.</h2></div><span className="section-index">02 — LEARNING</span></div><div className="learning-panel"><span className="learning-symbol">✳</span><div><h3>Learning resources</h3><p>Explore Society learning materials, event documents and selected pharmacology resources in the <Link href="/resources">Learning resources section</Link>.</p></div><span className="learning-stamp">SCIENCE<br/>IN ACTION</span></div></div></section>

    <section className="membership" id="membership"><div className="wrap membership-inner"><div><span className="eyebrow eyebrow-light">Be part of the community</span><h2>Good science moves<br/>forward together.</h2></div><div><p>Student, Academia and Industry life membership is for eligible MD Pharmacology graduates and current postgraduate students. The one-time fee is ₹2,000.</p><p>Check the Membership page for current application availability and requirements.</p><Link className="button button-outline" href="/membership">Membership information <span aria-hidden="true">→</span></Link></div></div></section>

    <SiteFooter/>
  </main>;
}
