'use client';

import {useRef} from 'react';
import Link from 'next/link';

type Props={query:string;review:string;payment:string};

export function RegistrationFilters({query,review,payment}:Props){
  const formRef=useRef<HTMLFormElement>(null);
  const timerRef=useRef<ReturnType<typeof setTimeout>|null>(null);
  function applyImmediately(){
    if(timerRef.current)clearTimeout(timerRef.current);
    formRef.current?.requestSubmit();
  }
  function applySearchAfterPause(){
    if(timerRef.current)clearTimeout(timerRef.current);
    timerRef.current=setTimeout(()=>formRef.current?.requestSubmit(),400);
  }
  return <form ref={formRef} action="/admin/registrations" method="get" className="registration-filters">
    <label>Search name, email, phone or TPS ID<input type="search" name="q" maxLength={120} defaultValue={query} placeholder="e.g. TPS-000014" onChange={applySearchAfterPause}/></label>
    <label>Review status<select name="review" defaultValue={review} onChange={applyImmediately}><option value="all">All reviews</option><option value="unverified">Unverified</option><option value="verified">Verified</option></select></label>
    <label>Payment status<select name="payment" defaultValue={payment} onChange={applyImmediately}><option value="all">All payments</option><option value="not_started">No payment recorded</option><option value="pending">Awaiting confirmation</option><option value="paid">Payment received</option><option value="failed">Payment failed</option><option value="refunded">Refunded</option></select></label>
    <Link href="/admin/registrations" className="registration-filter-clear">Clear filters</Link>
  </form>;
}
