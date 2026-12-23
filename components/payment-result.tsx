import Link from 'next/link';
import {createSupabaseAdminClient} from '@/lib/supabase/admin';

type PaymentStatus='paid'|'failed'|'cancelled'|'processing';
type PaymentKind='membership'|'event';

export async function PaymentResult({kind,status,orderId}:{kind:PaymentKind;status?:string;orderId?:string}){
  let result:PaymentStatus=status==='paid'||status==='failed'||status==='cancelled'?status:'processing';
  if(orderId&&/^order_[A-Za-z0-9]{1,70}$/.test(orderId)&&process.env.SUPABASE_SERVICE_ROLE_KEY){
    try{
      const db=createSupabaseAdminClient();
      const {data}=await db.from('payments').select('status').eq('provider','razorpay').eq('provider_order_id',orderId).maybeSingle();
      if(data?.status==='paid')result='paid';
      else if(result==='paid')result='processing';
    }catch{if(result==='paid')result='processing'}
  }else if(result==='paid')result='processing';
  const membership=kind==='membership';
  const content={
    paid:{tone:'success',symbol:'✓',eyebrow:'PAYMENT CONFIRMED',title:'Thank you. Your payment went through.',copy:membership?'The Society will now review the details in your membership application. If your details and eligibility are verified, a membership confirmation email will be sent to the email address you provided.':'Your event payment is confirmed and your registration is recorded. Keep an eye on your email for any event updates.',note:'You can safely leave this page.'},
    failed:{tone:'failed',symbol:'!',eyebrow:'PAYMENT NOT COMPLETED',title:'We could not complete this payment.',copy:'The payment may have been declined or interrupted. Check your bank or Razorpay payment status before trying again, especially if an amount appears to have been deducted.',note:'If you see a debit but no confirmation, contact the Society before making another payment.'},
    cancelled:{tone:'cancelled',symbol:'↗',eyebrow:'CHECKOUT CLOSED',title:'Checkout was closed before we confirmed payment.',copy:'Your application or registration may still be saved, but we have not confirmed a completed payment. If you submitted payment, check its status before retrying.',note:'Please contact the Society if you are unsure whether a payment went through.'},
    processing:{tone:'processing',symbol:'…',eyebrow:'CONFIRMATION IN PROGRESS',title:'Your payment is still being checked.',copy:'Razorpay has not yet provided a final confirmation. Do not submit another payment while this check is pending.',note:'Please check your email and return later if the status has not updated.'},
  }[result];
  return <main className={`payment-result payment-result-${content.tone}`}>
    <div className="payment-result-orbit payment-result-orbit-one"/><div className="payment-result-orbit payment-result-orbit-two"/>
    <section className="payment-result-card">
      <Link className="payment-result-brand" href="/" aria-label="Telangana Pharmacological Society home"><span>TPS</span><b>Telangana<br/>Pharmacological Society</b></Link>
      <div className="payment-result-symbol" aria-hidden="true">{content.symbol}</div>
      <span className="eyebrow">{content.eyebrow}</span>
      <h1>{content.title}</h1>
      <p className="payment-result-copy">{content.copy}</p>
      <p className="payment-result-note">{content.note}</p>
      <div className="payment-result-actions">
        <Link className="button" href={membership?'/membership':'/events'}>{membership?'Membership information':'Browse events'} <span aria-hidden="true">→</span></Link>
        <Link className="text-link" href="/contact">Contact the Society</Link>
      </div>
      <small className="payment-result-foot">Payment status is shown after server-side verification where available.</small>
    </section>
  </main>;
}
