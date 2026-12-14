import {notFound} from 'next/navigation';
import Link from 'next/link';
import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {PageIntro} from '@/components/page-intro';
import {updateRegistrationStatus} from '@/app/admin/actions';
import {DeleteEventRegistrationForm} from '@/components/delete-event-registration-form';
import {EventRegistrationFilters} from '@/components/event-registration-filters';

type Registration={id:string;full_name:string;email:string;phone:string;institution:string|null;designation:string|null;city:string|null;status:string;payment_status:string;created_at:string};
type SearchParams={q?:string;status?:string;payment?:string;notice?:string};

export default async function EventRegistrations({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<SearchParams>}){
  const [{id},{q='',status='',payment='',notice}]=await Promise.all([params,searchParams]);
  if(!hasSupabaseConfig())notFound();
  const db=await createSupabaseServerClient();
  const [{data:event},{data:allRows}]=await Promise.all([
    db.from('events').select('title').eq('id',id).maybeSingle(),
    db.from('event_registrations').select('id,full_name,email,phone,institution,designation,city,status,payment_status,created_at').eq('event_id',id).order('created_at',{ascending:false}),
  ]);
  if(!event)notFound();
  const rows=(allRows||[]) as Registration[];
  const search=q.trim().toLowerCase();
  const filtered=rows.filter(row=>{
    const matchesSearch=!search||[row.full_name,row.email,row.phone,row.institution,row.designation,row.city].some(value=>value?.toLowerCase().includes(search));
    return matchesSearch&&(!status||row.status===status)&&(!payment||row.payment_status===payment);
  });
  const paymentByRegistration=new Map<string,{provider_payment_id:string|null;provider_order_id:string|null;amount_minor:number;currency:string;created_at:string}>();
  if(filtered.length){const {data:payments}=await db.from('payments').select('event_registration_id,provider_payment_id,provider_order_id,amount_minor,currency,created_at').in('event_registration_id',filtered.map(row=>row.id)).order('created_at',{ascending:false});for(const item of payments||[])if(item.event_registration_id&&!paymentByRegistration.has(item.event_registration_id))paymentByRegistration.set(item.event_registration_id,item)}
  return <><PageIntro eyebrow="Admin / Event registrations" title={event.title} description={`${rows.length} registrations · ${filtered.length} shown`}/><section className="section"><div className="wrap"><div className="admin-actions"><Link className="button form-submit" href={`/admin/events/${id}/registrations/export`}>Download CSV ↓</Link><Link className="text-link" href={`/admin/events/${id}/edit`}>Event settings →</Link></div>{notice==='deleted'&&<p className="review-note">The unpaid registration was deleted.</p>}{rows.some(row=>row.payment_status==='pending')&&<p className="review-note">Some paid registrations still have pending payments. Check each order in Razorpay before cancelling its reserved place; a pending order may still complete payment.</p>}
    <EventRegistrationFilters query={q} status={status} payment={payment}/>
    {filtered.length?<div className="admin-table event-registration-table"><div className="admin-row registration-row admin-head"><span>Attendee</span><span>Affiliation</span><span>Status & payment</span><span>Registered / actions</span></div>{filtered.map(row=>{const paymentRecord=paymentByRegistration.get(row.id);return <div className="admin-row registration-row" key={row.id}><span>{row.full_name}<small>{row.email} · {row.phone}</small></span><span>{row.designation||'—'}<small>{[row.institution,row.city].filter(Boolean).join(' · ')||'Affiliation not provided'}</small></span><span><form action={updateRegistrationStatus} className="inline-admin-form"><input type="hidden" name="id" value={row.id}/><select name="status" defaultValue={row.status}><option value="registered">Registered</option><option value="attended">Attended</option><option value="cancelled">Cancelled</option></select><button className="text-link">Update</button></form><small>Payment: {row.payment_status}{paymentRecord&&<> · {paymentRecord.currency} {(paymentRecord.amount_minor/100).toFixed(2)} · {paymentRecord.provider_payment_id||paymentRecord.provider_order_id||'Reference pending'} · {new Date(paymentRecord.created_at).toLocaleString('en-IN')}</>}</small></span><span>{new Date(row.created_at).toLocaleString('en-IN')}{row.payment_status==='not_required'&&!paymentRecord&&<DeleteEventRegistrationForm id={row.id}/>}</span></div>})}</div>:<div className="empty-state"><h2>{rows.length?'No registrations match these filters':'No registrations yet'}</h2><p>{rows.length?'Clear or adjust your search to see more attendees.':'Attendees will appear here after they register.'}</p></div>}</div></section></>;
}
