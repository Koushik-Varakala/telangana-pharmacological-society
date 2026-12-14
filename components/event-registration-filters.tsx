'use client';
import {useRef} from 'react';
import Link from 'next/link';

export function EventRegistrationFilters({query,status,payment}:{query:string;status:string;payment:string}){
  const formRef=useRef<HTMLFormElement>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  function submit(){if(timer.current)clearTimeout(timer.current);formRef.current?.requestSubmit()}
  function search(){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(submit,400)}
  return <form ref={formRef} className="event-registration-filters" method="get">
    <label>Search attendee<input name="q" type="search" maxLength={120} defaultValue={query} placeholder="Name, email, phone or institution" onChange={search}/></label>
    <label>Registration status<select name="status" defaultValue={status} onChange={submit}><option value="">All statuses</option><option value="registered">Registered</option><option value="attended">Attended</option><option value="cancelled">Cancelled</option></select></label>
    <label>Payment status<select name="payment" defaultValue={payment} onChange={submit}><option value="">All payments</option><option value="not_required">Not required</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></label>
    <Link href="." className="registration-filter-clear">Clear filters</Link>
  </form>;
}
