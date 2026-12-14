import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {PageIntro} from '@/components/page-intro';
import Link from 'next/link';
import {DeleteEventForm} from '@/components/delete-event-form';

export const metadata={title:'Manage events | Society admin'};
export default async function ManageEvents(){
  let events:any[]=[];
  if(hasSupabaseConfig()){
    const db=await createSupabaseServerClient();
    const {data}=await db.from('events').select('id,title,slug,starts_at,published,fee_minor,capacity,registration_enabled,event_registrations(count)').order('starts_at',{ascending:false});
    events=data||[];
  }
  return <><PageIntro eyebrow="Admin / Events" title="Events" description="Create events and conferences, manage registrations, and pause sign-ups when needed."/><section className="section"><div className="wrap"><div className="admin-actions"><Link className="button form-submit" href="/admin/events/new">Create event <span>＋</span></Link></div>{events.length?<div className="admin-table admin-events"><div className="admin-row admin-head"><span>Event</span><span>Date</span><span>Visibility</span><span>Actions</span></div>{events.map(event=>{const registered=event.event_registrations?.[0]?.count||0;return <div className="admin-row" key={event.id}><span><Link href={`/admin/events/${event.id}/edit`}>{event.title}</Link><small>{event.slug} · {event.fee_minor?`₹${event.fee_minor/100}`:'Free'} · {registered}{event.capacity?` / ${event.capacity}`:''} attendee records · {event.registration_enabled?'Accepting registrations':'Registration paused'} · <Link href={`/admin/events/${event.id}/registrations`}>Manage attendees →</Link></small></span><span>{event.starts_at?new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeZone:'Asia/Kolkata'}).format(new Date(event.starts_at)):'Not set'}</span><span>{event.published?'Published':'Draft'}</span><span><DeleteEventForm id={event.id} hasRegistrations={registered>0}/></span></div>})}</div>:<div className="empty-state"><h2>No events yet</h2><p>Create a Society-approved event, add its details and then publish it when ready.</p></div>}</div></section></>;
}
