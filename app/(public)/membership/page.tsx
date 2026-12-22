import {PageIntro} from '@/components/page-intro';
import {MembershipApplicationForm} from '@/components/membership-application-form';
import {hasSupabaseConfig,createSupabaseServerClient} from '@/lib/supabase/server';
import {membershipApplicationsEnabled} from '@/lib/public-readiness';

export const metadata={title:'Membership',description:'Learn about Telangana Pharmacological Society membership categories, eligibility, application availability and fees.',alternates:{canonical:'/membership'}};
export const dynamic='force-dynamic';

const membershipOptions=[
  {name:'Student',description:'For postgraduate students currently enrolled in MD Pharmacology.'},
  {name:'Academia',description:'For eligible pharmacologists who have completed MD Pharmacology and work in academia.'},
  {name:'Industry',description:'For eligible pharmacologists who have completed MD Pharmacology and work in industry.'},
];
const displayOrder=['Student','Academia','Industry'];

export default async function MembershipPage(){
  const configured=hasSupabaseConfig();
  const enabled=membershipApplicationsEnabled();
  const paymentsReady=Boolean(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET&&process.env.RAZORPAY_WEBHOOK_SECRET&&process.env.SUPABASE_SERVICE_ROLE_KEY);
  let categories:{id:string;name:string;description:string|null;eligibility:string|null;fee_minor:number|null;currency:string}[]=[];
  if(configured){
    const db=await createSupabaseServerClient();
    const {data}=await db.from('membership_categories').select('id,name,description,eligibility,fee_minor,currency').eq('published',true);
    categories=(data||[]).filter(category=>displayOrder.includes(category.name)).sort((a,b)=>displayOrder.indexOf(a.name)-displayOrder.indexOf(b.name));
  }
  const categoryByName=new Map(categories.map(category=>[category.name.trim().toLowerCase(),category]));
  const details=membershipOptions.map(option=>{
    const record=categoryByName.get(option.name.toLowerCase());
    return {...option,fee:record?.fee_minor===undefined||record?.fee_minor===null?200000:record.fee_minor,currency:record?.currency||'INR',eligibility:record?.eligibility||option.description};
  });
  const formAvailable=configured&&enabled&&categories.length===membershipOptions.length;
  return <>
    <PageIntro eyebrow="Membership" title="Join a community advancing pharmacology." description="Choose a membership category and apply for one-time life membership."/>
    <section className="section membership-page">
      <div className="wrap">
        <div className="membership-intro">
          <div><span className="eyebrow">Life membership</span><h2>One membership. A shared professional community.</h2></div>
          <p>Membership is open to people who have completed MD Pharmacology and postgraduate students enrolled in MD Pharmacology. The Society will review each application and verify eligibility.</p>
        </div>
        <div className="membership-options membership-category-grid">
          {details.map(option=><article key={option.name}>
            <span className="eyebrow">{option.name}</span>
            <h3>{new Intl.NumberFormat('en-IN',{style:'currency',currency:option.currency,maximumFractionDigits:0}).format(option.fee/100)} <small>one-time</small></h3>
            <p>{option.eligibility}</p>
            <span className="membership-life-label">Life membership</span>
          </article>)}
        </div>
        <div className="membership-application-layout" id="apply">
          <div><span className="eyebrow">Application</span><h2>Membership applications</h2><p className="section-lede">The Society reviews applications and confirms eligibility. A payment, when required, does not by itself grant membership.</p></div>
          {formAvailable?<MembershipApplicationForm categories={categories.map(({id,name,fee_minor,currency})=>({id,name,fee_minor,currency}))} paymentsReady={paymentsReady}/>:<div className="empty-state"><h2>{!enabled?'Online applications are currently closed':'Membership application form unavailable'}</h2><p>{!enabled?'No application information is collected through this page while applications are closed. Contact the Society for updates.':'The online application service is not available right now. No application information is collected through this page.'}</p><a className="text-link" href="/contact">Contact the Society →</a></div>}
        </div>
        <p className="membership-policy-note">Before applying, review the <a href="/privacy-policy">Privacy Notice</a> to understand how application information is used and contact the Society with any questions.</p>
      </div>
    </section>
  </>;
}
