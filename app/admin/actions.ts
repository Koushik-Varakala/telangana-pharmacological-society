'use server';
import {revalidatePath} from 'next/cache';
import {redirect} from 'next/navigation';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {text,validEmail,validPhone} from '@/lib/validation';
import {sendMembershipVerificationEmail} from '@/lib/notifications';

async function adminClient(){const db=await createSupabaseServerClient();const {data:{user}}=await db.auth.getUser();if(!user)throw new Error('Sign in required');const {data:profile}=await db.from('admin_profiles').select('role').eq('id',user.id).maybeSingle();if(profile?.role!=='admin')throw new Error('Administrator access required');return db}
function slugify(value:string){return value.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100)}
function optionalDate(value:string){if(!value)return null;const local=value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/);const parsed=new Date(local?`${local[1]}T${local[2]}:${local[3]||'00'}+05:30`:value);if(!Number.isFinite(parsed.getTime()))throw new Error('Enter a valid date and time.');return parsed.toISOString()}
function isValidDateOnly(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(`${value}T00:00:00.000Z`);return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value}

export async function saveEvent(form:FormData){
  const db=await adminClient();
  const id=text(form.get('id'),80),title=text(form.get('title'),180),slug=slugify(text(form.get('slug'),120)||title),description=text(form.get('description'),8000);
  if(!title||!slug||!description)throw new Error('Title, slug and description are required.');
  const eventFormat=text(form.get('event_format'),30)||'In person';
  if(!['In person','Online','Hybrid'].includes(eventFormat))throw new Error('Choose a valid event format.');
  const fee=Number(form.get('fee_rupees')||0),capacity=form.get('capacity')?Number(form.get('capacity')):null;
  if(!Number.isSafeInteger(fee)||fee<0||fee>10000000)throw new Error('Fee must be a valid rupee amount.');
  if(capacity!==null&&(!Number.isSafeInteger(capacity)||capacity<1||capacity>1000000))throw new Error('Capacity must be a positive whole number.');
  const startsAt=optionalDate(text(form.get('starts_at'),40)),endsAt=optionalDate(text(form.get('ends_at'),40)),opensAt=optionalDate(text(form.get('registration_opens_at'),40)),closesAt=optionalDate(text(form.get('registration_closes_at'),40));
  if(startsAt&&endsAt&&new Date(endsAt)<new Date(startsAt))throw new Error('Event end time must be after its start time.');
  if(opensAt&&closesAt&&new Date(closesAt)<new Date(opensAt))throw new Error('Registration closing time must be after its opening time.');
  const contactEmail=text(form.get('event_contact_email'),254),contactPhone=text(form.get('event_contact_phone'),24);
  if(contactEmail&&!validEmail(contactEmail))throw new Error('Enter a valid registration contact email.');
  if(contactPhone&&!validPhone(contactPhone))throw new Error('Enter a valid registration contact phone.');
  const poster=text(form.get('poster_path'),500),brochure=text(form.get('brochure_path'),500);
  if([poster,brochure].some(path=>path&&(!path.startsWith('assets/')||path.includes('..'))))throw new Error('Event assets must be uploaded to the Society assets folder.');
  const payload={title,slug,description,event_type:text(form.get('event_type'),80)||'Academic programme',event_format:eventFormat,starts_at:startsAt,ends_at:endsAt,venue:text(form.get('venue'),240)||null,venue_details:text(form.get('venue_details'),1200)||null,audience:text(form.get('audience'),600)||null,organiser_info:text(form.get('organiser_info'),1500)||null,registration_instructions:text(form.get('registration_instructions'),1200)||null,event_contact_email:contactEmail||null,event_contact_phone:contactPhone||null,certificate_info:text(form.get('certificate_info'),600)||null,registration_enabled:form.get('registration_enabled')==='on',poster_path:poster||null,brochure_path:brochure||null,registration_opens_at:opensAt,registration_closes_at:closesAt,capacity,fee_minor:fee*100,published:form.get('published')==='on',updated_at:new Date().toISOString()};
  let previous:{poster_path:string|null;brochure_path:string|null}|null=null;
  if(id){const {data}=await db.from('events').select('poster_path,brochure_path').eq('id',id).maybeSingle();previous=data}
  const result=id?await db.from('events').update(payload).eq('id',id):await db.from('events').insert(payload);
  if(result.error){
    console.error('Could not save Society event.',{code:result.error.code||'unknown'});
    redirect(id?`/admin/events/${id}/edit?notice=save-failed`:'/admin/events/new?notice=save-failed');
  }
  const removed=[previous?.poster_path&&previous.poster_path!==payload.poster_path?previous.poster_path:null,previous?.brochure_path&&previous.brochure_path!==payload.brochure_path?previous.brochure_path:null].filter((path):path is string=>Boolean(path));
  if(removed.length)await db.storage.from('society-public-assets').remove(removed);
  revalidatePath('/events');revalidatePath('/events/[slug]','page');revalidatePath('/');revalidatePath('/admin/events');redirect('/admin/events');
}

const contentTables={announcements:{fields:['title','slug','summary','body','image_path','expires_on'],table:'announcements'},committee:{fields:['display_name','role_title','biography','photo_path'],table:'committee_members'},publications:{fields:['title','summary','category','cover_path','file_path'],table:'publications'},resources:{fields:['title','description','category','file_path'],table:'resources'}} as const;
type ContentKind=keyof typeof contentTables;
export async function saveContent(form:FormData){
  const db=await adminClient();
  const kind=text(form.get('kind'),30) as ContentKind;
  const config=contentTables[kind];
  if(!config)throw new Error('Unsupported content type.');
  const id=text(form.get('id'),80);
  const payload:Record<string,unknown>={};
  const assetFields=['image_path','photo_path','cover_path','file_path'];
  for(const field of config.fields){
    if(field==='expires_on'){
      const date=text(form.get(field),10);
      if(date&&!isValidDateOnly(date))throw new Error('Enter a valid expiry date.');
      payload[field]=date||null;
    }else if(assetFields.includes(field)){
      const path=text(form.get(field),500);
      if(path&&(!path.startsWith('assets/')||path.includes('..')))throw new Error('Choose an uploaded Society asset.');
      payload[field]=path||null;
    }else payload[field]=text(form.get(field),field==='body'?10000:field==='summary'||field==='description'||field==='biography'?3000:240)||null;
  }
  if(kind==='committee'){
    if(!payload.display_name||!payload.role_title)throw new Error('Name and role are required.');
    payload.confirmed=form.get('confirmed')==='on';
    payload.published=form.get('published')==='on'&&payload.confirmed===true;
  }else{
    if(!payload.title)throw new Error('Title is required.');
    payload.published=form.get('published')==='on';
    if(kind==='announcements'){
      payload.slug=slugify(String(payload.slug||'')||String(payload.title));
      if(!payload.slug)throw new Error('Add a URL slug using letters or numbers.');
      payload.published_at=payload.published?new Date().toISOString():null;
    }
  }
  const result=id?await db.from(config.table).update(payload).eq('id',id):await db.from(config.table).insert(payload);
  if(result.error)throw new Error(`Could not save record: ${result.error.message}`);
  revalidatePath('/');revalidatePath('/announcements');revalidatePath('/executive-committee');revalidatePath('/events');revalidatePath('/publications');revalidatePath('/resources');
  redirect(`/admin/content/${kind}`);
}

export async function deletePublication(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Publication id is required.');const {data,error}=await db.from('publications').delete().eq('id',id).select('id').maybeSingle();if(error)throw new Error(`Could not delete publication: ${error.message}`);if(!data)throw new Error('Publication was not found or could not be deleted.');revalidatePath('/');revalidatePath('/publications');revalidatePath('/admin/content/publications');redirect('/admin/content/publications')}

export async function deleteAnnouncement(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Announcement id is required.');const {data,error}=await db.from('announcements').delete().eq('id',id).select('id').maybeSingle();if(error)throw new Error(`Could not delete announcement: ${error.message}`);if(!data)throw new Error('Announcement was not found or could not be deleted.');revalidatePath('/');revalidatePath('/announcements');revalidatePath('/admin/content/announcements');redirect('/admin/content/announcements')}

export async function deleteContentRecord(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const kind=text(form.get('kind'),24);const table=kind==='committee'?'committee_members':kind==='resources'?'resources':null;if(!id||!table)throw new Error('Choose a valid content record to delete.');const {data,error}=await db.from(table).delete().eq('id',id).select('id').maybeSingle();if(error)throw new Error(`Could not delete record: ${error.message}`);if(!data)throw new Error('Record was not found or could not be deleted.');revalidatePath('/');revalidatePath('/executive-committee');revalidatePath('/resources');revalidatePath(`/admin/content/${kind}`);redirect(`/admin/content/${kind}`)}

export async function deleteEvent(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Event id is required.');const {count,error:countError}=await db.from('event_registrations').select('id',{count:'exact',head:true}).eq('event_id',id);if(countError)throw new Error('Could not check event registrations.');if((count||0)>0)redirect(`/admin/events/${id}/edit?notice=registrations`);const {data:event,error}=await db.from('events').delete().eq('id',id).select('id').maybeSingle();if(error)throw new Error(`Could not delete event: ${error.message}`);if(!event)throw new Error('Event was not found or could not be deleted.');revalidatePath('/');revalidatePath('/events');revalidatePath('/admin/events');redirect('/admin/events')}

export async function saveMembershipCategory(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const name=text(form.get('name'),120);const fee=Number(form.get('fee_rupees')||0);if(!name||!Number.isSafeInteger(fee)||fee<0||fee>10000000)throw new Error('Enter a category name and valid whole-rupee fee.');const payload={name,description:text(form.get('description'),2000)||null,eligibility:text(form.get('eligibility'),2000)||null,fee_minor:fee*100,currency:'INR',published:form.get('published')==='on'};const result=id?await db.from('membership_categories').update(payload).eq('id',id):await db.from('membership_categories').insert(payload);if(result.error)throw new Error(`Could not save membership category: ${result.error.message}`);revalidatePath('/membership');redirect('/admin/membership-categories')}

export async function updateApplicationStatus(form:FormData){
  const db=await adminClient();
  const id=text(form.get('id'),80);
  const status=text(form.get('status'),20);
  if(!id||!['unverified','verified'].includes(status))throw new Error('Choose Unverified or Verified.');
  const {data:{user}}=await db.auth.getUser();
  if(!user)throw new Error('Sign in required.');
  const {data:application,error:readError}=await db.from('membership_applications').select('status,email,full_name,verification_email_submitted_at,membership_id').eq('id',id).maybeSingle();
  if(readError||!application)throw new Error('Membership registration was not found.');
  const {error}=await db.from('membership_applications').update({status,verified_at:status==='verified'?new Date().toISOString():null,verified_by:status==='verified'?user.id:null}).eq('id',id);
  if(error)throw new Error('Could not update verification status.');
  const {data:updatedApplication,error:updatedReadError}=await db.from('membership_applications').select('membership_id').eq('id',id).maybeSingle();
  if(updatedReadError||!updatedApplication)throw new Error('Status was saved, but the TPS registration ID could not be loaded.');
  if(status==='verified'&&!updatedApplication.membership_id)throw new Error('Status was saved, but no TPS registration ID was assigned. Apply the registration ID migration and retry.');
  let notice='status-saved';
  if(status==='verified'&&application.status!=='verified'){
    let result:'accepted'|'not_configured'|'failed'='failed';
    try{result=await sendMembershipVerificationEmail({name:application.full_name,email:application.email,membershipId:updatedApplication.membership_id||''})}catch{result='failed'}
    if(result==='accepted'){
      const {error:emailLogError}=await db.from('membership_applications').update({verification_email_submitted_at:new Date().toISOString()}).eq('id',id);
      notice=emailLogError?'email-log-failed':'verified-email-accepted';
    }else notice=result==='not_configured'?'verified-email-not-configured':'verified-email-failed';
  }
  revalidatePath('/admin/applications');revalidatePath('/admin/registrations');
  redirect(`/admin/registrations?notice=${notice}`);
}

export async function resendMembershipVerificationEmail(form:FormData){
  const db=await adminClient();
  const id=text(form.get('id'),80);
  const {data:application,error}=await db.from('membership_applications').select('status,email,full_name,membership_id').eq('id',id).maybeSingle();
  if(error||!application||application.status!=='verified'||!application.membership_id)throw new Error('Verify the registration and ensure it has a TPS registration ID before sending its confirmation email.');
  let result:'accepted'|'not_configured'|'failed'='failed';
  try{result=await sendMembershipVerificationEmail({name:application.full_name,email:application.email,membershipId:application.membership_id})}catch{result='failed'}
  if(result==='accepted'){
    const {error:logError}=await db.from('membership_applications').update({verification_email_submitted_at:new Date().toISOString()}).eq('id',id);
    revalidatePath('/admin/registrations');
    redirect(`/admin/registrations?notice=${logError?'email-log-failed':'email-resent'}`);
  }
  revalidatePath('/admin/registrations');
  redirect(`/admin/registrations?notice=${result==='not_configured'?'email-not-configured':'email-failed'}`);
}

export async function updateMembershipPaymentStatus(form:FormData){
  const db=await adminClient();
  const id=text(form.get('id'),80);
  const status=text(form.get('payment_status'),20);
  if(!id||!['not_started','pending','paid','failed','refunded'].includes(status))throw new Error('Choose a valid payment status.');
  const {data:{user}}=await db.auth.getUser();
  if(!user)throw new Error('Sign in required.');
  const {data:application,error:readError}=await db.from('membership_applications').select('id').eq('id',id).maybeSingle();
  if(readError||!application)throw new Error('Membership registration was not found.');
  const {data:payment,error:paymentReadError}=await db.from('payments').select('id').eq('membership_application_id',id).order('created_at',{ascending:false}).limit(1).maybeSingle();
  if(paymentReadError)throw new Error('Could not check the payment record.');
  if(status==='not_started'&&payment)throw new Error('This application has a payment record. Choose a payment status that reflects its gateway transaction.');
  const {error:updateError}=await db.from('membership_applications').update({payment_status:status,payment_status_updated_at:new Date().toISOString(),payment_status_updated_by:user.id}).eq('id',id);
  if(updateError)throw new Error('Could not update the application payment status.');
  if(payment){
    const {error:paymentUpdateError}=await db.from('payments').update({status,updated_at:new Date().toISOString()}).eq('id',payment.id);
    if(paymentUpdateError)throw new Error('Status saved on the registration, but could not update its payment record.');
  }
  revalidatePath('/admin/applications');revalidatePath('/admin/registrations');
  redirect('/admin/registrations?notice=payment-status-saved');
}

export async function updateMessageStatus(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const status=text(form.get('status'),20);if(!['new','read','resolved'].includes(status))throw new Error('Invalid message status.');const {error}=await db.from('contact_messages').update({status}).eq('id',id);if(error)throw new Error('Could not update message status.');revalidatePath('/admin/messages')}

export async function updateRegistrationStatus(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const status=text(form.get('status'),20);if(!id||!['registered','cancelled','attended'].includes(status))throw new Error('Choose a valid registration status.');const {data:registration,error:readError}=await db.from('event_registrations').select('event_id,payment_status').eq('id',id).maybeSingle();if(readError||!registration)throw new Error('Registration was not found.');if(status==='cancelled'&&registration.payment_status==='pending')throw new Error('Payment is still pending. Confirm its status in the Razorpay dashboard before cancelling this reserved place.');const {error}=await db.from('event_registrations').update({status}).eq('id',id);if(error)throw new Error('Could not update registration status.');revalidatePath(`/admin/events/${registration.event_id}/registrations`);revalidatePath(`/admin/events/${registration.event_id}/registrations/export`)}

export async function deleteEventRegistration(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Registration id is required.');const {data:registration,error:readError}=await db.from('event_registrations').select('event_id,payment_status').eq('id',id).maybeSingle();if(readError||!registration)throw new Error('Registration was not found.');if(registration.payment_status!=='not_required')throw new Error('This registration has a payment state. Cancel it instead to preserve its payment history.');const {count,error:paymentError}=await db.from('payments').select('id',{count:'exact',head:true}).eq('event_registration_id',id);if(paymentError)throw new Error('Could not check payment history.');if((count||0)>0)throw new Error('This registration has payment history and cannot be deleted.');const {error}=await db.from('event_registrations').delete().eq('id',id);if(error)throw new Error('Could not delete the registration.');revalidatePath('/admin/events');revalidatePath(`/admin/events/${registration.event_id}/registrations`);redirect(`/admin/events/${registration.event_id}/registrations?notice=deleted`)}

export async function saveSpeaker(form:FormData){const db=await adminClient();const eventId=text(form.get('event_id'),80);const name=text(form.get('name'),160);if(!eventId||!name)throw new Error('Event and speaker name are required.');const {error}=await db.from('event_speakers').insert({event_id:eventId,name,title:text(form.get('title'),180)||null,biography:text(form.get('biography'),2000)||null});if(error)throw new Error('Could not save speaker.');revalidatePath('/events');revalidatePath('/events/[slug]','page');revalidatePath(`/admin/events/${eventId}/edit`);redirect(`/admin/events/${eventId}/edit`)}

export async function saveScheduleItem(form:FormData){const db=await adminClient();const eventId=text(form.get('event_id'),80);const title=text(form.get('title'),180);if(!eventId||!title)throw new Error('Event and schedule title are required.');const start=optionalDate(text(form.get('starts_at'),40)),end=optionalDate(text(form.get('ends_at'),40));if(start&&end&&new Date(end)<new Date(start))throw new Error('Schedule end time must be after its start time.');const {error}=await db.from('event_schedule').insert({event_id:eventId,title,description:text(form.get('description'),2000)||null,starts_at:start,ends_at:end});if(error)throw new Error('Could not save schedule item.');revalidatePath('/events');revalidatePath('/events/[slug]','page');revalidatePath(`/admin/events/${eventId}/edit`);redirect(`/admin/events/${eventId}/edit`)}

export async function deleteEventProgramItem(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const kind=text(form.get('kind'),20);const table=kind==='speaker'?'event_speakers':kind==='schedule'?'event_schedule':null;if(!id||!table)throw new Error('Choose a valid event item.');const {data:item,error:readError}=await db.from(table).select('event_id').eq('id',id).maybeSingle();if(readError||!item)throw new Error('Event item was not found.');const {error}=await db.from(table).delete().eq('id',id);if(error)throw new Error(`Could not delete event item: ${error.message}`);revalidatePath('/events');revalidatePath('/events/[slug]','page');revalidatePath(`/admin/events/${item.event_id}/edit`);redirect(`/admin/events/${item.event_id}/edit`)}

export async function saveGalleryAlbum(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const title=text(form.get('title'),180);if(!title)throw new Error('Album title is required.');const date=text(form.get('event_date'),10);if(date&&!isValidDateOnly(date))throw new Error('Enter a valid album date.');const payload={title,description:text(form.get('description'),2000)||null,event_date:date||null,published:form.get('published')==='on'};const {error}=id?await db.from('gallery_albums').update(payload).eq('id',id):await db.from('gallery_albums').insert(payload);if(error)throw new Error(`Could not save album: ${error.message}`);revalidatePath('/gallery');revalidatePath('/admin/gallery');redirect('/admin/gallery')}

export async function addGalleryImage(form:FormData){const db=await adminClient();const albumId=text(form.get('album_id'),80);const filePath=text(form.get('file_path'),500);const caption=text(form.get('caption'),240);if(!albumId||!filePath.startsWith('gallery/')||filePath.includes('..'))throw new Error('Upload a gallery image before saving.');const {error}=await db.from('gallery_images').insert({album_id:albumId,file_path:filePath,caption:caption||null});if(error)throw new Error('Could not add gallery image.');revalidatePath('/gallery');revalidatePath('/admin/gallery');redirect('/admin/gallery')}

export async function saveGalleryImageCaption(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Gallery image id is required.');const caption=text(form.get('caption'),240);const {error}=await db.from('gallery_images').update({caption:caption||null}).eq('id',id);if(error)throw new Error(`Could not update photo caption: ${error.message}`);revalidatePath('/gallery');revalidatePath('/admin/gallery');redirect('/admin/gallery')}

export async function saveHomepageGalleryImage(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);const featured=form.get('featured')==='on';const priorityText=text(form.get('priority'),3);if(!id)throw new Error('Gallery image id is required.');const {data:current,error:currentError}=await db.from('gallery_images').select('id,album_id').eq('id',id).maybeSingle();if(currentError||!current)throw new Error('Gallery image was not found.');let priority:number|null=null;if(featured){priority=Number(priorityText);if(!Number.isInteger(priority)||priority<1||priority>20)throw new Error('Choose a homepage priority from 1 to 20.');const {data:conflict,error:readError}=await db.from('gallery_images').select('id').eq('album_id',current.album_id).eq('homepage_priority',priority).neq('id',id).limit(1).maybeSingle();if(readError)throw new Error('Could not check the existing homepage photo order.');if(conflict)throw new Error(`Priority ${priority} is already assigned in this album. Choose another position.`)}const {data:image,error}=await db.from('gallery_images').update({homepage_priority:priority}).eq('id',id).select('id').maybeSingle();if(error||!image)throw new Error('Could not save this homepage photo selection.');revalidatePath('/');revalidatePath('/admin/gallery');redirect('/admin/gallery')}

export async function saveHomepageGalleryOrder(form:FormData){
  const db=await adminClient();
  const albumId=text(form.get('album_id'),80);
  let order:unknown,featured:unknown;
  try{order=JSON.parse(String(form.get('order')||''));featured=JSON.parse(String(form.get('featured')||''));}catch{throw new Error('The photo order could not be read. Reload the album and try again.')}
  if(!albumId||!Array.isArray(order)||!Array.isArray(featured)||order.length>500||featured.length>20||order.some(id=>typeof id!=='string'||! /^[0-9a-f-]{36}$/i.test(id))||featured.some(id=>typeof id!=='string'||! /^[0-9a-f-]{36}$/i.test(id)))throw new Error('The submitted photo order is invalid.');
  const orderIds=order as string[],featuredIds=featured as string[];
  if(new Set(orderIds).size!==orderIds.length||new Set(featuredIds).size!==featuredIds.length||featuredIds.some(id=>!orderIds.includes(id)))throw new Error('The submitted photo order contains duplicate or unknown photos.');
  const {data:album,error:albumError}=await db.from('gallery_albums').select('id').eq('id',albumId).maybeSingle();
  if(albumError||!album)throw new Error('The gallery album could not be found.');
  const {data:albumImages,error:imagesError}=await db.from('gallery_images').select('id').eq('album_id',albumId);
  if(imagesError||!albumImages)throw new Error('Could not verify the album photos.');
  const actualIds=new Set(albumImages.map(image=>image.id));
  if(actualIds.size!==orderIds.length||orderIds.some(id=>!actualIds.has(id)))throw new Error('The album photos changed. Reload the page before saving this order.');
  const {error:clearError}=await db.from('gallery_images').update({homepage_priority:null}).eq('album_id',albumId);
  if(clearError)throw new Error('Could not reset the existing carousel order. No new order was saved.');
  const updates=await Promise.all(featuredIds.map((id,index)=>db.from('gallery_images').update({homepage_priority:index+1}).eq('id',id).eq('album_id',albumId)));
  if(updates.some(result=>result.error))throw new Error('The order could not be fully saved. Reload the album and save it again.');
  revalidatePath('/');revalidatePath('/admin/gallery');
  redirect(`/admin/gallery?open=${encodeURIComponent(albumId)}#gallery-album-${albumId}`);
}

export async function saveHomepageGallerySettings(form:FormData){const db=await adminClient();const limitText=text(form.get('limit'),2);const limit=Number(limitText);const albumId=text(form.get('album_id'),80);if(!Number.isInteger(limit)||limit<1||limit>20)throw new Error('Choose between 1 and 20 homepage photos.');if(albumId){const {data:album,error:albumError}=await db.from('gallery_albums').select('id').eq('id',albumId).eq('published',true).maybeSingle();if(albumError||!album)throw new Error('Choose a published album for the homepage.')}const {error}=await db.from('site_settings').upsert({key:'homepage_gallery',value:{limit,album_id:albumId||null},updated_at:new Date().toISOString()},{onConflict:'key'});if(error)throw new Error('Could not save the homepage gallery settings. Apply the homepage gallery migration and try again.');revalidatePath('/');revalidatePath('/admin/gallery');redirect('/admin/gallery')}

export async function deleteGalleryImage(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Gallery image id is required.');const {data:image,error:readError}=await db.from('gallery_images').select('id,file_path').eq('id',id).maybeSingle();if(readError)throw new Error('Could not find the gallery image.');if(!image)throw new Error('Gallery image was not found.');if(!image.file_path.startsWith('gallery/')||image.file_path.includes('..'))throw new Error('Gallery image path is invalid.');const {error}=await db.from('gallery_images').delete().eq('id',id);if(error)throw new Error(`Could not delete gallery image: ${error.message}`);const {error:storageError}=await db.storage.from('society-public-assets').remove([image.file_path]);if(storageError)throw new Error('The gallery image record was deleted, but its stored file could not be removed.');revalidatePath('/gallery');revalidatePath('/admin/gallery');redirect('/admin/gallery')}

export async function deleteGalleryAlbum(form:FormData){const db=await adminClient();const id=text(form.get('id'),80);if(!id)throw new Error('Gallery album id is required.');const {data:images,error:readError}=await db.from('gallery_images').select('file_path').eq('album_id',id);if(readError)throw new Error('Could not load the album images.');const paths=(images||[]).map(image=>image.file_path);if(paths.some(path=>!path.startsWith('gallery/')||path.includes('..')))throw new Error('An album image path is invalid.');const {data:album,error}=await db.from('gallery_albums').delete().eq('id',id).select('id').maybeSingle();if(error)throw new Error(`Could not delete gallery album: ${error.message}`);if(!album)throw new Error('Gallery album was not found or could not be deleted.');if(paths.length){const {error:storageError}=await db.storage.from('society-public-assets').remove(paths);if(storageError)throw new Error('The album was deleted, but one or more stored images could not be removed.');}revalidatePath('/gallery');revalidatePath('/admin/gallery');redirect('/admin/gallery')}
