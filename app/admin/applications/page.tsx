import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {PageIntro} from '@/components/page-intro';
import Link from 'next/link';
import {resendMembershipVerificationEmail,updateApplicationStatus,updateMembershipPaymentStatus} from '@/app/admin/actions';
import {RegistrationFilters} from '@/components/registration-filters';
import {AdminActionButton} from '@/components/admin-action-button';

export const metadata={title:'Membership registrations | Society admin'};
type MembershipApplication={
  id:string;full_name:string;email:string;phone:string;category_id:string|null;gender:string|null;
  date_of_birth:string|null;designation:string|null;institution:string|null;tsmc_registration_number:string|null;
  working_address:string|null;permanent_address:string|null;eligibility_confirmed:boolean;status:string;
  payment_status:string;created_at:string;verified_at:string|null;verification_email_submitted_at:string|null;
  payment_status_updated_at:string|null;membership_id:string|null;
};
type NoticeKey='status-saved'|'verified-email-accepted'|'verified-email-not-configured'|'verified-email-failed'|'email-log-failed'|'email-resent'|'email-not-configured'|'email-failed'|'payment-status-saved';
const noticeText:Record<NoticeKey,string>={
  'status-saved':'Verification status saved.',
  'verified-email-accepted':'Marked verified. The confirmation email was accepted by the email provider.',
  'verified-email-not-configured':'Marked verified. Email is not configured yet, so no confirmation was sent.',
  'verified-email-failed':'Marked verified, but the email provider did not accept the confirmation. You can retry below.',
  'email-log-failed':'The provider accepted the email, but its submission time could not be recorded. Check the provider dashboard before retrying.',
  'email-resent':'The confirmation email was accepted by the email provider.',
  'email-not-configured':'Email is not configured yet. No confirmation was sent.',
  'email-failed':'The email provider did not accept the confirmation. Check its settings and retry.',
  'payment-status-saved':'Payment status updated.',
};
function paymentLabel(status:string){return status==='paid'?'Payment received':status==='failed'?'Payment failed':status==='pending'?'Awaiting payment confirmation':status==='refunded'?'Refunded':'No payment recorded'}
function paymentTone(status:string){return status==='paid'?'paid':status==='failed'?'failed':status==='pending'?'pending':'neutral'}

export default async function Applications({searchParams}:{searchParams?:{notice?:string;q?:string;review?:string;payment?:string}}){
  let rows:MembershipApplication[]=[];
  const paymentByApplication=new Map<string,{provider_payment_id:string|null;provider_order_id:string|null;created_at:string;amount_minor:number;currency:string;status:string}>();
  const categoryById=new Map<string,string>();
  if(hasSupabaseConfig()){
    const db=await createSupabaseServerClient();
    const {data}=await db.from('membership_applications').select('id,full_name,email,phone,category_id,gender,date_of_birth,designation,institution,tsmc_registration_number,working_address,permanent_address,eligibility_confirmed,status,payment_status,created_at,verified_at,verification_email_submitted_at,payment_status_updated_at,membership_id').order('created_at',{ascending:false});
    rows=data||[];
    if(rows.length){
      const categoryIds=[...new Set(rows.map(row=>row.category_id).filter((id):id is string=>Boolean(id)))];
      const [{data:payments},{data:categories}]=await Promise.all([
        db.from('payments').select('membership_application_id,provider_payment_id,provider_order_id,created_at,amount_minor,currency,status').in('membership_application_id',rows.map(row=>row.id)).order('created_at',{ascending:false}),
        categoryIds.length?db.from('membership_categories').select('id,name').in('id',categoryIds):Promise.resolve({data:[]}),
      ]);
      for(const payment of payments||[])if(payment.membership_application_id&&!paymentByApplication.has(payment.membership_application_id))paymentByApplication.set(payment.membership_application_id,payment);
      for(const category of categories||[])categoryById.set(category.id,category.name);
    }
  }
  const query=(searchParams?.q||'').trim().toLocaleLowerCase('en-IN').slice(0,120);
  const reviewFilter:string=['unverified','verified'].includes(searchParams?.review||'')?searchParams?.review||'all':'all';
  const paymentFilter:string=['not_started','pending','paid','failed','refunded'].includes(searchParams?.payment||'')?searchParams?.payment||'all':'all';
  const filteredRows=rows.filter(row=>{
    if(reviewFilter!=='all'&&row.status!==reviewFilter)return false;
    if(paymentFilter!=='all'&&row.payment_status!==paymentFilter)return false;
    if(!query)return true;
    const searchable=[row.full_name,row.email,row.phone,row.membership_id,row.category_id?categoryById.get(row.category_id):''].filter(Boolean).join(' ').toLocaleLowerCase('en-IN');
    return searchable.includes(query);
  });
  const noticeValue=searchParams?.notice;
  const notice=noticeValue&&Object.prototype.hasOwnProperty.call(noticeText,noticeValue)?noticeText[noticeValue as NoticeKey]:null;
  return <>
    <PageIntro eyebrow="Admin / Membership" title="Membership registrations" description="Review each application and mark it Unverified or Verified. Payment status is managed separately. Verification confirms the application review; membership remains subject to the Society’s approval process."/>
    <section className="section"><div className="wrap registrations-admin">
      {notice&&<p className="admin-notice" role="status">{notice}</p>}
      <div className="registrations-toolbar"><p>Showing {filteredRows.length} of {rows.length} {rows.length===1?'application':'applications'} · New submissions start as <strong>Unverified</strong>.</p><Link className="button form-submit" href="/admin/applications/export">Download CSV ↓</Link></div>
      <RegistrationFilters query={searchParams?.q||''} review={reviewFilter} payment={paymentFilter}/>
      {filteredRows.length?<div className="membership-registration-list">{filteredRows.map(row=>{
        const payment=paymentByApplication.get(row.id);
        const details=[['Email',row.email],['Mobile',row.phone],['Category',row.category_id?categoryById.get(row.category_id)||'Unavailable':null],['Gender',row.gender],['Date of birth',row.date_of_birth],['Designation',row.designation],['Institution / college',row.institution],['TSMC registration',row.tsmc_registration_number],['Eligibility confirmed',row.eligibility_confirmed?'Yes':'No'],['Working / college address',row.working_address],['Permanent address',row.permanent_address]] as const;
        const verified=row.status==='verified';
        return <article className="membership-registration-card" key={row.id}>
          <header className="membership-registration-header">
            <div><span className="eyebrow">Submitted {new Date(row.created_at).toLocaleString('en-IN')}</span><h2>{row.full_name}</h2>{verified&&row.membership_id&&<p className="membership-id-chip"><span>TPS registration ID</span><strong>{row.membership_id}</strong></p>}</div>
            <div className="registration-status-badges">
              <span className={`status-pill ${verified?'status-pill--verified':'status-pill--unverified'}`}>{verified?'Verified':'Unverified'}</span>
              <span className={`status-pill payment-pill--${paymentTone(row.payment_status)}`}>{paymentLabel(row.payment_status)}</span>
            </div>
          </header>
          <details className="registration-details"><summary>View application details</summary><dl className="application-private-details">{details.filter(([,value])=>value!==null).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>
          {payment&&<div className="payment-reference-panel"><strong>{payment.currency} {(payment.amount_minor/100).toFixed(2)}</strong><span>{payment.provider_payment_id?`Payment reference: ${payment.provider_payment_id}`:payment.provider_order_id?`Order reference: ${payment.provider_order_id}`:'No gateway reference recorded'}</span><small>Last payment record · {new Date(payment.created_at).toLocaleString('en-IN')}</small></div>}
          {!payment&&row.payment_status!=='not_started'&&<p className="payment-manual-note">Payment status has no linked gateway transaction. Confirm it against Razorpay before treating it as collected.</p>}
          {row.payment_status_updated_at&&<p className="payment-manual-note">Payment status was manually adjusted · {new Date(row.payment_status_updated_at).toLocaleString('en-IN')}</p>}
          <div className="registration-controls">
            <form action={updateApplicationStatus} className="registration-control-form">
              <input type="hidden" name="id" value={row.id}/>
              <label>Application review<select name="status" defaultValue={verified?'verified':'unverified'}><option value="unverified">Unverified</option><option value="verified">Verified</option></select></label>
              <AdminActionButton kind="review">Save review</AdminActionButton>
            </form>
            <form action={updateMembershipPaymentStatus} className="registration-control-form">
              <input type="hidden" name="id" value={row.id}/>
              <label>Payment status<select name="payment_status" defaultValue={['pending','paid','failed','refunded'].includes(row.payment_status)?row.payment_status:'not_started'}>
                <option value="not_started">No payment recorded</option><option value="pending">Awaiting confirmation</option><option value="paid">Payment received</option><option value="failed">Payment failed</option><option value="refunded">Refunded</option>
              </select></label>
              <AdminActionButton kind="payment">Update payment</AdminActionButton>
            </form>
          </div>
          {verified&&<footer className="registration-email-row">
            <span>{row.verification_email_submitted_at?`Confirmation accepted by email provider · ${new Date(row.verification_email_submitted_at).toLocaleString('en-IN')}`:'Confirmation email not yet submitted'}</span>
            <form action={resendMembershipVerificationEmail}><input type="hidden" name="id" value={row.id}/><AdminActionButton kind="email">{row.verification_email_submitted_at?'Resend confirmation':'Send confirmation email'}</AdminActionButton></form>
          </footer>}
        </article>;
      })}</div>:rows.length?<div className="empty-state"><h2>No matching applications</h2><p>Try a different name, email, TPS ID or status filter.</p><Link className="text-link" href="/admin/registrations">Clear filters</Link></div>:<div className="empty-state"><h2>No membership registrations yet</h2><p>Submitted membership applications will appear here, separately from contact messages and event attendee registrations.</p></div>}
    </div></section>
  </>;
}
