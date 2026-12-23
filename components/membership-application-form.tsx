'use client';

import Script from 'next/script';
import {useRef,useState} from 'react';
import {societyCheckoutConfig,type RazorpayCheckoutResult} from '@/lib/razorpay-browser';
import {PaymentProgress} from '@/components/payment-progress';

type Category={id:string;name:string;fee_minor:number|null;currency:string};
type PaymentOrder={keyId:string;orderId:string;amount:number;currency:string;description:string;applicationId:string};
type Customer={fullName:string;email:string;phone:string};

export function MembershipApplicationForm({categories,paymentsReady}:{categories:Category[];paymentsReady:boolean}){
  const formRef=useRef<HTMLFormElement>(null);
  const submitting=useRef(false);
  const [selectedId,setSelectedId]=useState('');
  const [order,setOrder]=useState<PaymentOrder|null>(null);
  const [customer,setCustomer]=useState<Customer|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [paymentPhase,setPaymentPhase]=useState<'preparing'|'verifying'|null>(null);
  const redirecting=useRef(false);
  const [scriptReady,setScriptReady]=useState(false);
  const category=categories.find(item=>item.id===selectedId);
  const isStudent=category?.name.trim().toLowerCase()==='student';
  const needsPayment=Boolean(category&&category.fee_minor&&category.fee_minor>0);
  const unsupportedCurrency=Boolean(needsPayment&&category?.currency!=='INR');
  const fee=category?.fee_minor!==null&&category?.fee_minor!==undefined?new Intl.NumberFormat('en-IN',{style:'currency',currency:category.currency,maximumFractionDigits:2}).format(category.fee_minor/100):'';

  function showPaymentResult(status:'paid'|'failed'|'cancelled'|'processing',orderId?:string){
    if(redirecting.current)return;
    redirecting.current=true;
    const orderQuery=orderId?`&order_id=${encodeURIComponent(orderId)}`:'';
    window.location.assign(`/membership/payment-result?status=${status}${orderQuery}`);
  }

  function openCheckout(currentOrder:PaymentOrder,values:Customer){
    if(!window.Razorpay){setMessage('Secure checkout is loading. Please try again in a moment.');return}
    setBusy(true);
    const checkout=new window.Razorpay({
      key:currentOrder.keyId,amount:currentOrder.amount,currency:currentOrder.currency,
      name:'Telangana Pharmacological Society',description:currentOrder.description,order_id:currentOrder.orderId,
      prefill:{name:values.fullName,email:values.email,contact:values.phone},notes:{application_id:currentOrder.applicationId},config:societyCheckoutConfig,theme:{color:'#183b43'},
      handler:async(result:RazorpayCheckoutResult)=>{
        setPaymentPhase('verifying');
        try{
          const response=await fetch('/api/payments/verify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(result)});
          const data=await response.json();
          showPaymentResult(response.ok&&data.status==='paid'?'paid':'processing',result.razorpay_order_id||currentOrder.orderId);
        }catch{showPaymentResult('processing',currentOrder.orderId)}
      },
      modal:{ondismiss:()=>showPaymentResult('cancelled',currentOrder.orderId)}
    });
    checkout.on('payment.failed',()=>showPaymentResult('failed',currentOrder.orderId));
    checkout.open();
  }

  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(submitting.current)return;
    submitting.current=true;
    const form=event.currentTarget;
    const data=new FormData(form);
      const values={fullName:String(data.get('full_name')||''),email:String(data.get('email')||''),phone:String(data.get('phone')||'')};
    setBusy(true);setMessage('');
    if(needsPayment)setPaymentPhase('preparing');
    const endpoint=needsPayment?'/api/membership/pay':'/api/membership';
    try{
      if(needsPayment&&!paymentsReady)throw new Error('Online payment is unavailable. Please contact the Society for membership application updates.');
      if(needsPayment&&!scriptReady)throw new Error('Secure checkout is loading. Please try again in a moment.');
      const response=await fetch(endpoint,{method:'POST',body:data});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Could not submit the application.');
      if(needsPayment){const currentOrder:PaymentOrder=result;setOrder(currentOrder);setCustomer(values);setPaymentPhase(null);setBusy(false);openCheckout(currentOrder,values);return}
      form.reset();setSelectedId('');
      setMessage('Thank you. Your membership enquiry has been received. It does not grant membership.');
    }catch(error){setPaymentPhase(null);setMessage(error instanceof Error?error.message:'Please try again later.')}
    finally{submitting.current=false;setBusy(false)}
  }

  return <>
    <PaymentProgress phase={paymentPhase}/>
    {needsPayment&&paymentsReady&&<Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onReady={()=>setScriptReady(true)} onError={()=>setMessage('Secure checkout could not load. Please refresh and try again.')}/>}
    <form ref={formRef} className="form-card" onSubmit={submit}>
      {needsPayment&&!paymentsReady&&<p className="review-note">Online payment will open after the Society payment account is configured.</p>}
      {unsupportedCurrency&&<p className="review-note">Online membership payment is currently available in INR only.</p>}
      <label>Full name <span>(as it should appear on the life-membership certificate)</span><input name="full_name" required maxLength={120} autoCapitalize="characters"/><small className="field-help">The application will be recorded in capitals.</small></label>
      <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
      <label>Mobile number<input name="phone" type="tel" required maxLength={24} autoComplete="tel"/></label>
      <label>Membership category<select name="category_id" required value={selectedId} onChange={event=>{setSelectedId(event.target.value);setOrder(null);setMessage('')}}><option value="" disabled>Select a category</option>{categories.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {category&&<p className="payment-fee">One-time life membership fee <strong>{fee||'To be confirmed'}</strong></p>}
      {category&&<p className="eligibility-hint">{isStudent?'Student membership is for postgraduate students currently enrolled in MD Pharmacology.':'Academia and Industry membership are for applicants who have completed MD Pharmacology.'}</p>}
      <label>Gender<select name="gender" required defaultValue=""><option value="" disabled>Select an option</option><option value="female">Female</option><option value="male">Male</option><option value="prefer_not_to_say">Prefer not to say</option></select></label>
      <label>Date of birth<input name="date_of_birth" type="date" required max={new Date().toISOString().slice(0,10)}/></label>
      <label>Designation<input name="designation" required maxLength={120} placeholder={isStudent?'Postgraduate MD Pharmacology student':''}/></label>
      <label>{isStudent?'College / institution':'Institution / employer'}<input name="institution" required maxLength={180} autoComplete="organization"/></label>
      <label>TSMC registration number <span>{isStudent?'(if applicable)':'(required for Academia and Industry)'}</span><input name="tsmc_registration_number" maxLength={80} required={!isStudent}/></label>
      <label>{isStudent?'College / department address':'Working address'}<textarea name="working_address" required minLength={8} maxLength={1000} rows={3}/><small className="field-help">Enter at least 8 characters.</small></label>
      <label>Permanent address<textarea name="permanent_address" required minLength={8} maxLength={1000} rows={3} autoComplete="street-address"/><small className="field-help">Enter at least 8 characters.</small></label>
      <label className="consent"><input name="eligibility_confirmed" type="checkbox" required/><span>I confirm that I have completed MD Pharmacology or am currently enrolled as a postgraduate student in MD Pharmacology. The Society will verify eligibility.</span></label>
      <label className="consent"><input name="consent" type="checkbox" required/><span>I consent to the Society using these details to review my membership application and contact me about it. Read the <a href="/privacy-policy">Privacy Notice</a>.</span></label>
      <label className="honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
      {order&&customer?<button className="button form-submit" type="button" disabled={busy} onClick={()=>openCheckout(order,customer)}>{busy?'Waiting for payment…':'Continue payment'}</button>:<button className="button form-submit" disabled={busy||!category||(needsPayment&&(!paymentsReady||unsupportedCurrency||!scriptReady))}>{busy?'Submitting…':needsPayment?`Apply and pay · ${fee}`:'Send membership enquiry'}<span aria-hidden="true">→</span></button>}
      {needsPayment&&<small className="payment-note">Submitting an application and payment does not automatically grant membership. The Society will review the application.</small>}
      <p className="form-message" role="status">{message}</p>
    </form>
  </>;
}
