import {PageIntro} from '@/components/page-intro';

export const metadata={title:'Terms of Use',description:'Read the terms for using the Telangana Pharmacological Society website, event registration and membership services.',alternates:{canonical:'/terms'}};

export default function TermsPage(){
  return <>
    <PageIntro eyebrow="Website information" title="Terms of use" description="A clear guide to using the Telangana Pharmacological Society website."/>
    <section className="section"><div className="wrap prose">
      <h2>Using this website</h2>
      <p>This website shares information about the Telangana Pharmacological Society, its committee, announcements, publications, learning resources, events and membership. By using the website, you agree to use it lawfully and respectfully.</p>
      <h2>Academic and health information</h2>
      <p>Website content is for general Society, educational and academic information. It is not medical advice, diagnosis or treatment guidance and does not replace advice from a qualified healthcare professional. Do not use it to make decisions about an individual patient or to change a medicine or treatment.</p>
      <h2>Membership</h2>
      <p>A membership application asks the Society to review eligibility; submitting an application or making a payment does not by itself grant membership. The Society confirms membership after its review and administrative process. Current categories, eligibility and fees are shown on the <a href="/membership">Membership page</a>. Online applications may be closed; the page indicates when a form is available.</p>
      <h2>Events and registrations</h2>
      <p>Event dates, venues, speakers, fees and registration availability are shown on each event page and may change. A registration is subject to the event’s published capacity, eligibility and instructions. The Society will use the contact details provided to communicate material changes where applicable. Read any event-specific refund, transfer and cancellation information before making a payment. Contact the Society first if those arrangements are not shown.</p>
      <h2>Responsible use</h2>
      <p>Do not submit false information, access another person’s records, attempt to enter administrator areas, interfere with the website, upload malicious files or use personal information without authority. The Society may restrict access or submissions that threaten the website, its users or its records.</p>
      <h2>Society materials and external links</h2>
      <p>Society names, emblems and original website materials belong to the Society or their respective owners. Please obtain permission before reproducing them unless applicable law allows otherwise. Third-party materials remain the responsibility of their owners.</p>
      <p>External links are provided for reference. They lead to websites operated by other organisations; the Society does not control those websites or their content, availability or privacy practices. A link alone does not mean that the Society endorses or is affiliated with the organisation.</p>
      <h2>Availability and corrections</h2>
      <p>The Society may update content and features to keep the website useful, correct information or meet operational needs. If a time-sensitive event detail matters to you, contact the Society to confirm it.</p>
      <h2>Privacy and contact</h2>
      <p>Information submitted through website forms is handled as described in the <a href="/privacy-policy">Privacy Notice</a>. For questions about this website or these terms, email <a href="mailto:telanganapharmasociety@gmail.com">telanganapharmasociety@gmail.com</a> or call <a href="tel:+917569434904">+91 75694 34904</a>.</p>
      <p>These terms are subject to applicable laws of India.</p>
    </div></section>
  </>;
}
