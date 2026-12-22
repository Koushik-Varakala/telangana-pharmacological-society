import {NextResponse} from 'next/server';
import {createSupabaseAdminClient} from '@/lib/supabase/admin';
import {razorpayAuthorization,razorpayConfig} from '@/lib/razorpay';
import {text,validDateOnly,validEmail,validPhone} from '@/lib/validation';
import {isSameOriginRequest,submissionGuard} from '@/lib/public-readiness';

type RazorpayOrderResult={id?:unknown;amount?:unknown;currency?:unknown;error?:{code?:unknown;field?:unknown}};
function safeProviderLabel(value:unknown){return typeof value==='string'&&/^[A-Z0-9_]{1,64}$/i.test(value)?value:undefined}

export async function POST(request:Request){
  if(!isSameOriginRequest(request))return NextResponse.json({error:'This payment request could not be verified. Refresh the page and try again.'},{status:403});
  const contentLength=Number(request.headers.get('content-length')||0);
  if(contentLength>20_000)return NextResponse.json({error:'The application request is too large.'},{status:413});
  const blocked=submissionGuard(request,'membership-pay');if(blocked)return NextResponse.json({error:blocked.message},{status:blocked.status});
  const config=razorpayConfig();
  if(!config?.webhookSecret||!process.env.SUPABASE_SERVICE_ROLE_KEY)return NextResponse.json({error:'Online membership payment is not available until the Society payment setup is complete.'},{status:503});
  let form:FormData;
  try{form=await request.formData()}catch{return NextResponse.json({error:'The application form could not be read. Please refresh and try again.'},{status:400})}
  if(text(form.get('website')))return NextResponse.json({error:'Invalid request.'},{status:400});
  const fullName=text(form.get('full_name'),120).toLocaleUpperCase('en-IN'),email=text(form.get('email'),254).toLowerCase(),phone=text(form.get('phone'),24);
  const designation=text(form.get('designation'),120),institution=text(form.get('institution'),180);
  const categoryId=text(form.get('category_id'),80),gender=text(form.get('gender'),32),dateOfBirth=text(form.get('date_of_birth'),10),tsmc=text(form.get('tsmc_registration_number'),81),workingAddress=text(form.get('working_address'),1001),permanentAddress=text(form.get('permanent_address'),1001),consent=form.get('consent')==='on',eligibilityConfirmed=form.get('eligibility_confirmed')==='on';
  if(!fullName||!validEmail(email)||!validPhone(phone)||!designation||!institution||!categoryId||!['female','male','prefer_not_to_say'].includes(gender)||!validDateOnly(dateOfBirth)||tsmc.length>80||workingAddress.length<8||workingAddress.length>1000||permanentAddress.length<8||permanentAddress.length>1000||!consent||!eligibilityConfirmed)return NextResponse.json({error:'Please check the required application details, eligibility confirmation and consent.'},{status:400});

  const db=createSupabaseAdminClient();
  const {data:application,error:applicationError}=await db.rpc('create_paid_membership_application',{
    p_full_name:fullName,p_email:email,p_phone:phone,p_designation:designation,
    p_institution:institution,p_category_id:categoryId,p_consent:consent,p_gender:gender,
    p_date_of_birth:dateOfBirth,p_tsmc_registration_number:tsmc||null,p_working_address:workingAddress,
    p_permanent_address:permanentAddress,p_eligibility_confirmed:eligibilityConfirmed,
  });
  if(applicationError||!application){
    const message=applicationError?.message||'';
    const status=message.includes('current membership category')?400:message.includes('does not have an approved payable fee')||message.includes('INR')?409:400;
    return NextResponse.json({error:status===400?'Please check your application details.':message},{status});
  }
  const applicationId=String(application.application_id||'');
  const amount=Number(application.amount_minor);
  const currency=String(application.currency||'');
  const categoryName=String(application.category_name||'Membership');
  if(!applicationId||!Number.isSafeInteger(amount)||amount<100||currency!=='INR')return NextResponse.json({error:'This membership category is not configured for online payment.'},{status:503});

  if(application.existing){
    const {data:existingPayment}=await db.from('payments').select('id,provider_order_id,amount_minor,currency,status').eq('membership_application_id',applicationId).eq('provider','razorpay').order('created_at',{ascending:false}).limit(1).maybeSingle();
    if(existingPayment?.status==='paid')return NextResponse.json({error:'This application is already paid and is being reviewed by the Society.'},{status:409});
    if(existingPayment?.provider_order_id&&(existingPayment.status==='created'||existingPayment.status==='pending'))return NextResponse.json({keyId:config.keyId,orderId:existingPayment.provider_order_id,amount:existingPayment.amount_minor,currency:existingPayment.currency,description:categoryName,applicationId});
    if(existingPayment&&(existingPayment.status==='created'||existingPayment.status==='pending'))return NextResponse.json({error:'A payment order is already being prepared for this application. Please wait a moment and try again.'},{status:409});
  }

  const {data:payment,error:paymentInsertError}=await db.from('payments').insert({membership_application_id:applicationId,provider:'razorpay',amount_minor:amount,currency,status:'created'}).select('id').single();
  if(paymentInsertError)return NextResponse.json({error:'Could not prepare the payment. Please wait briefly, then try again.'},{status:409});
  const {error:applicationUpdateError}=await db.from('membership_applications').update({payment_status:'pending'}).eq('id',applicationId);
  if(applicationUpdateError){await db.from('payments').update({status:'failed'}).eq('id',payment.id);return NextResponse.json({error:'Could not prepare the application for payment. Please try again later.'},{status:500});}
  const receipt=`TPSM${payment.id.replaceAll('-','')}`;
  let orderResponse:Response;
  try{
    orderResponse=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{authorization:razorpayAuthorization(config.keyId,config.keySecret),'content-type':'application/json'},body:JSON.stringify({amount,currency,receipt,notes:{membership_application_id:applicationId,membership_category:categoryName}}),cache:'no-store',signal:AbortSignal.timeout(15000)});
  }catch(error){
    console.error('[Razorpay order API unavailable]',{name:error instanceof Error?error.name:'UnknownError'});
    await db.from('payments').update({status:'failed'}).eq('id',payment.id);
    await db.from('membership_applications').update({payment_status:'failed'}).eq('id',applicationId);
    return NextResponse.json({error:'Payment service could not be reached. Please try again later.'},{status:502});
  }
  const order=await orderResponse.json().catch(()=>null) as RazorpayOrderResult|null;
  if(!orderResponse.ok){
    console.error('[Razorpay order request rejected]',{status:orderResponse.status,code:safeProviderLabel(order?.error?.code),field:safeProviderLabel(order?.error?.field)});
    await db.from('payments').update({status:'failed'}).eq('id',payment.id);
    await db.from('membership_applications').update({payment_status:'failed'}).eq('id',applicationId);
    const error=orderResponse.status===401||orderResponse.status===403
      ?'Razorpay rejected the payment credentials. Check that the test Key ID and matching Key Secret are current in .env.local, then restart the development server.'
      :orderResponse.status===400
        ?'Razorpay rejected the order details. Confirm the membership fee and currency in the membership category setup.'
        :'Razorpay could not create the payment order. Please try again later.';
    return NextResponse.json({error},{status:orderResponse.status===400?422:502});
  }
  if(typeof order?.id!=='string'||order.amount!==amount||order.currency!==currency){
    console.error('[Razorpay returned an unexpected order response]',{orderIdPresent:typeof order?.id==='string',amountMatches:order?.amount===amount,currencyMatches:order?.currency===currency});
    await db.from('payments').update({status:'failed'}).eq('id',payment.id);
    await db.from('membership_applications').update({payment_status:'failed'}).eq('id',applicationId);
    return NextResponse.json({error:'Razorpay returned an invalid order response. No payment was opened; please contact the Society administrator.'},{status:502});
  }
  const {error:saveOrderError}=await db.from('payments').update({provider_order_id:order.id}).eq('id',payment.id);
  if(saveOrderError){
    await db.from('payments').update({status:'failed'}).eq('id',payment.id);
    await db.from('membership_applications').update({payment_status:'failed'}).eq('id',applicationId);
    return NextResponse.json({error:'The payment order could not be linked to the application.'},{status:500});
  }
  return NextResponse.json({keyId:config.keyId,orderId:order.id,amount,currency,description:categoryName,applicationId});
}
