'use client';

import {useEffect} from 'react';

export function PaymentProgress({phase}:{phase:'preparing'|'verifying'|null}){
  useEffect(()=>{
    if(!phase)return;
    const protectNavigation=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',protectNavigation);
    return ()=>window.removeEventListener('beforeunload',protectNavigation);
  },[phase]);

  if(!phase)return null;
  const verifying=phase==='verifying';
  return <div className="payment-progress-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="payment-progress-title" aria-describedby="payment-progress-copy">
    <div className="payment-progress-card">
      <div className="payment-progress-art" aria-hidden="true"><span/><span/><span/><b>₹</b></div>
      <span className="eyebrow">TELANGANA PHARMACOLOGICAL SOCIETY</span>
      <h2 id="payment-progress-title">{verifying?'Confirming your payment':'Preparing secure checkout'}</h2>
      <p id="payment-progress-copy">{verifying?'Please keep this page open while we check the payment. Do not go back, refresh or close this page.':'Your application is being prepared for Razorpay. Please keep this page open.'}</p>
      <div className="payment-progress-track" aria-hidden="true"><span/></div>
      <small>{verifying?'This usually takes a few seconds.':'Secure checkout will open next.'}</small>
    </div>
  </div>;
}
