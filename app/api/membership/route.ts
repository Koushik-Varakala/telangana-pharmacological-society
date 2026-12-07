import {NextResponse} from 'next/server';
import {createSupabaseServerClient,hasSupabaseConfig} from '@/lib/supabase/server';
import {text,validDateOnly,validEmail,validPhone} from '@/lib/validation';
import {notifySociety} from '@/lib/notifications';
import {submissionGuard} from '@/lib/public-readiness';
export async function POST(request:Request){
  const blocked=submissionGuard(request,'membership');if(blocked)return NextResponse.json({error:blocked.message},{status:blocked.status});
  if(!hasSupabaseConfig())return NextResponse.json({error:'Online applications are not available yet. Please contact the Society when official contact details are published.'},{status:503});
  const body=await request.formData();
  if(text(body.get('website')))return NextResponse.json({ok:true});
  const fullName=text(body.get('full_name'),120).toLocaleUpperCase('en-IN'),email=text(body.get('email'),254).toLowerCase(),phone=text(body.get('phone'),24),designation=text(body.get('designation'),120),institution=text(body.get('institution'),180),categoryId=text(body.get('category_id'),80),gender=text(body.get('gender'),32),dateOfBirth=text(body.get('date_of_birth'),10),tsmc=text(body.get('tsmc_registration_number'),81),workingAddress=text(body.get('working_address'),1001),permanentAddress=text(body.get('permanent_address'),1001),consent=body.get('consent')==='on',eligibilityConfirmed=body.get('eligibility_confirmed')==='on';
  if(!fullName||!validEmail(email)||!validPhone(phone)||!categoryId||!designation||!institution||!['female','male','prefer_not_to_say'].includes(gender)||!validDateOnly(dateOfBirth)||tsmc.length>80||workingAddress.length<8||workingAddress.length>1000||permanentAddress.length<8||permanentAddress.length>1000||!consent||!eligibilityConfirmed)return NextResponse.json({error:'Please complete the required fields, confirm the eligibility criteria, and provide valid contact details.'},{status:400});
  const db=await createSupabaseServerClient();
  const {data:category}=await db.from('membership_categories').select('id,name,fee_minor').eq('id',categoryId).eq('published',true).maybeSingle();
  if(!category)return NextResponse.json({error:'Please select a current membership category.'},{status:400});
  if(category.name.trim().toLowerCase()!=='student'&&!tsmc)return NextResponse.json({error:'A TSMC registration number is required for this category.'},{status:400});
  if(category.fee_minor&&category.fee_minor>0)return NextResponse.json({error:'This membership category requires payment during application submission.'},{status:409});
  const {error}=await db.from('membership_applications').insert({full_name:fullName,email,phone,gender,date_of_birth:dateOfBirth,designation,institution,tsmc_registration_number:tsmc||null,working_address:workingAddress,permanent_address:permanentAddress,eligibility_confirmed:eligibilityConfirmed,category_id:categoryId,consent_at:new Date().toISOString(),status:'unverified',payment_status:'not_started'});
  if(error)return NextResponse.json({error:'We could not save your application. Please try later.'},{status:500});
  const notification=await notifySociety({subject:'New Society membership application',text:`Name: ${fullName}\nCategory: ${category.name}\nEmail: ${email}\nMobile: ${phone}`}).catch(()=>({sent:false}));
  return NextResponse.json({ok:true,notificationSent:notification.sent});
}
