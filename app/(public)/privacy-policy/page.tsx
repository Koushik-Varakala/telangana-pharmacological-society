import {PageIntro} from '@/components/page-intro';

export const metadata={title:'Privacy | Telangana Pharmacological Society'};

export default function PrivacyPage(){
  return <>
    <PageIntro eyebrow="Website information" title="Privacy notice" description="This draft explains the information the website is designed to collect. The Society must approve the final notice and operating rules before membership applications open."/>
    <section className="section">
      <div className="wrap prose">
        <h2>Information collected</h2>
        <p>A membership application requests the applicant’s name, email address, mobile number, category, gender, date of birth, designation, institution, TSMC registration number where required, working or college address, permanent address, eligibility confirmation and consent. An event registration requests name, email, phone, institution, designation, city and consent. A contact enquiry may include name, email, subject and message.</p>
        <h2>Why the Society uses it</h2>
        <p>These details are intended to assess membership eligibility, administer applications and event registrations, maintain Society records, process a payment when an approved payment service is enabled, and respond to enquiries. Please do not submit medical or other sensitive information through general forms.</p>
        <h2>Storage and access</h2>
        <p>The website is built to store application and registration records in the Society’s Supabase project and to restrict private records to authorised administrators. Before applications open, the Society should verify the production database access rules, administrator list, account ownership and data-retention process. The website is hosted through Vercel.</p>
        <p>If online payment is enabled, checkout is provided by Razorpay. The Society website is not designed to collect or store card or UPI credentials. Email notifications may be sent through a Society-approved email provider once configured.</p>
        <h2>Retention and requests</h2>
        <p>The Society still needs to approve how long each type of record is retained, how an applicant can request access or correction, and when records may be deleted. For privacy questions, contact <a href="mailto:telanganapharmasociety@gmail.com">telanganapharmasociety@gmail.com</a>.</p>
        <div className="review-note"><strong>Draft — not yet approved.</strong> Membership applications remain closed until the Society approves this notice and confirms the operational details above. This draft is not legal advice.</div>
      </div>
    </section>
  </>;
}
