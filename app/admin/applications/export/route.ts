import {NextResponse} from 'next/server';
import {createSupabaseServerClient} from '@/lib/supabase/server';
import {csvCell} from '@/lib/csv';
export async function GET(){
  const db=await createSupabaseServerClient();
  const {data,error}=await db.from('membership_applications').select('id,membership_id,full_name,email,phone,category_id,gender,date_of_birth,designation,institution,tsmc_registration_number,working_address,permanent_address,eligibility_confirmed,status,payment_status,created_at').order('created_at',{ascending:false});
  if(error)return NextResponse.json({error:'Could not export applications.'},{status:500});
  const rowsData=data||[],ids=rowsData.map(row=>row.id),categoryIds=[...new Set(rowsData.map(row=>row.category_id).filter((id):id is string=>Boolean(id)))];
  const [{data:payments},{data:categories}]=await Promise.all([
    ids.length?db.from('payments').select('membership_application_id,provider_order_id,provider_payment_id,amount_minor,currency,status,created_at').in('membership_application_id',ids).order('created_at',{ascending:false}):Promise.resolve({data:[]}),
    categoryIds.length?db.from('membership_categories').select('id,name').in('id',categoryIds):Promise.resolve({data:[]}),
  ]);
  const latest=new Map<string,NonNullable<typeof payments>[number]>();
  for(const payment of payments||[])if(payment.membership_application_id&&!latest.has(payment.membership_application_id))latest.set(payment.membership_application_id,payment);
  const categoryById=new Map((categories||[]).map(category=>[category.id,category.name]));
  const headers=['TPS registration ID','Name','Email','Mobile','Membership category','Gender','Date of birth','Designation','Institution / college','TSMC registration','Working / college address','Permanent address','Eligibility confirmed','Application status','Payment status','Payment reference','Order reference','Amount','Payment recorded at','Application created'];
  const rows=rowsData.map(row=>{const payment=latest.get(row.id);return [row.membership_id,row.full_name,row.email,row.phone,row.category_id?categoryById.get(row.category_id):'',row.gender,row.date_of_birth,row.designation,row.institution,row.tsmc_registration_number,row.working_address,row.permanent_address,row.eligibility_confirmed?'Yes':'No',row.status,row.payment_status,payment?.provider_payment_id,payment?.provider_order_id,payment?`${payment.currency} ${(payment.amount_minor/100).toFixed(2)}`:'',payment?.created_at,row.created_at].map(csvCell).join(',')});
  return new NextResponse([headers.map(csvCell).join(','),...rows].join('\r\n'),{headers:{'content-type':'text/csv; charset=utf-8','content-disposition':'attachment; filename="membership-applications.csv"','cache-control':'private, no-store'}});
}
