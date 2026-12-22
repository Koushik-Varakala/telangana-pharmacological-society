import {PageIntro} from '@/components/page-intro';

export const metadata={title:'Privacy Notice',description:'Learn what information the Telangana Pharmacological Society website collects, why it is used and how to contact the Society about privacy.',alternates:{canonical:'/privacy-policy'}};

export default function PrivacyPage(){
  return <>
    <PageIntro eyebrow="Website information" title="Privacy notice" description="What information the Telangana Pharmacological Society website uses, why it is used and how to contact the Society about it."/>
    <section className="section"><div className="wrap prose">
      <div className="review-note"><strong>Before submitting information:</strong> form availability is shown on the relevant page. If a form is closed, do not send personal application details by email unless the Society specifically asks for them.</div>
      <h2>Who handles your information</h2>
      <p>The Telangana Pharmacological Society (the Society) is responsible for personal information submitted through this website. For privacy questions or requests about information you have submitted, email <a href="mailto:telanganapharmasociety@gmail.com">telanganapharmasociety@gmail.com</a> or call <a href="tel:+917569434904">+91 75694 34904</a>. Please include enough information for the Society to identify your request, but do not send passwords, payment credentials or medical records.</p>
      <h2>Information collected through forms</h2>
      <ul>
        <li><strong>Membership:</strong> name, email, phone, membership category, gender, date of birth, designation, institution, TSMC registration number where applicable, working or college address, permanent address, eligibility confirmation and consent.</li>
        <li><strong>Event registration:</strong> name, email, phone and, where requested, institution, designation and city. An event form may request additional details only when the event explains their purpose.</li>
        <li><strong>Contact messages:</strong> name, email, optional subject and message.</li>
        <li><strong>Payments:</strong> when online payment is available, the Society’s payment provider handles checkout credentials. The website stores transaction references, amount, currency and payment status; it is not designed to collect card numbers, UPI PINs or banking passwords.</li>
      </ul>
      <p>Do not submit patient details, medical records, passwords or other sensitive information in a general enquiry or registration form.</p>
      <h2>Why information is used</h2>
      <p>The Society uses form submissions to review membership eligibility, administer event and membership applications, maintain related Society records, contact applicants about their submission, answer enquiries and reconcile payments where applicable. Information is not used for unrelated promotional messages through these forms.</p>
      <h2>Website providers and access</h2>
      <p>The website uses Supabase for database, sign-in and file storage, and Vercel for hosting. Razorpay handles checkout when online payments are enabled. An email provider may deliver Society messages when configured. These providers process information needed to provide and secure their services under their own terms and privacy notices.</p>
      <p>Application, registration and message records are restricted to authorised Society administrators and the service providers needed to operate the website. Access is protected by administrator sign-in and database access controls. The Society reviews access and provider settings as part of its ongoing administration.</p>
      <h2>How long information is kept</h2>
      <p>The Society keeps submitted information for as long as it is needed to handle the request, maintain relevant Society records, reconcile payments or meet applicable record-keeping requirements. When information is no longer needed for those purposes, it is deleted or de-identified where practical. Payment and financial records may need to remain for reconciliation or legal requirements.</p>
      <h2>Your requests and choices</h2>
      <p>You may contact the Society to ask about personal information submitted through this website, request a correction, or ask for deletion where the Society is able to do so. The Society may need to verify your identity and may retain records that are still required for administration, payment reconciliation or applicable requirements. Use the email or telephone details above.</p>
      <h2>Security and updates</h2>
      <p>The Society uses access controls and secure connections to help protect information. No online service can guarantee absolute security. Please use the website only over a secure connection and contact the Society promptly if you believe information was submitted to the wrong place.</p>
      <p>This notice may be updated when the website or Society’s information practices change. The current version is the one published on this page.</p>
      <h2>Applicable privacy requirements</h2>
      <p>The Society handles information under applicable Indian privacy and information-security requirements. The Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025 have phased commencement provisions; the provisions in force at the relevant time apply. See the <a href="https://www.indiacode.nic.in/indiacode/handle/123456789/22037?view_type=browse" target="_blank" rel="noopener noreferrer">Act on India Code</a> and the <a href="https://www.meity.gov.in/documents/act-and-policies/enforcement-timeline-for-the-dpdp-act-2025-gDOxUjMtQWa?pageTitle=Enforcement-Timeline-for-the-DPDP-Act-2025.pdf" target="_blank" rel="noopener noreferrer">MeitY commencement information</a>.</p>
    </div></section>
  </>;
}
