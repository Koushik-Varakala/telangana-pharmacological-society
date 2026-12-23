import type {Metadata} from 'next';
import {PaymentResult} from '@/components/payment-result';

export const metadata:Metadata={title:'Membership Payment Status',robots:{index:false,follow:false}};
export default async function MembershipPaymentResult({searchParams}:{searchParams:Promise<{status?:string;order_id?:string}>}){
  const {status,order_id:orderId}=await searchParams;
  return <PaymentResult kind="membership" status={status} orderId={orderId}/>;
}
