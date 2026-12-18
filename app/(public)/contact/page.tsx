import {PageIntro} from '@/components/page-intro';
import {SubmitForm} from '@/components/submit-form';
import {hasSupabaseConfig} from '@/lib/supabase/server';
import {publicFormsEnabled} from '@/lib/public-readiness';

export const metadata={title:'Contact | Telangana Pharmacological Society'};
export const dynamic='force-dynamic';

const pharmacologyLinks=[
  {label:'Pharmacovigilance Programme of India',description:'Indian medicine-safety reporting and programme information.',href:'https://ipc.gov.in/PvPI/about.html'},
  {label:'WHO pharmacovigilance',description:'World Health Organization overview of medicine safety monitoring.',href:'https://www.who.int/teams/regulation-prequalification/regulation-and-safety/pharmacovigilance'},
  {label:'MD Pharmacology postgraduate training guidelines',description:'National Medical Commission postgraduate training guidance.',href:'https://nmc.org.in/whats-new/download/770'},
];

export default function ContactPage(){
  const configured=hasSupabaseConfig();
  const enabled=publicFormsEnabled();
  return <>
    <PageIntro eyebrow="Get in touch" title="Contact the Society" description="Reach the Telangana Pharmacological Society by email or telephone. An approved postal address and Society social profiles can be added when confirmed."/>
    <section className="section">
      <div className="wrap">
        <div className="form-layout">
          <div>
            <span className="eyebrow">Society contact</span>
            <h2>We welcome your message.</h2>
            <p className="section-lede">Please do not include sensitive personal or medical information in general enquiries.</p>
            <div className="contact-details">
              <p><strong>Telephone</strong><br/><a href="tel:+917569434904">+91 75694 34904</a></p>
              <p><strong>Email</strong><br/><a href="mailto:telanganapharmasociety@gmail.com">telanganapharmasociety@gmail.com</a></p>
              <p><strong>Postal address</strong><br/>Osmania Medical College, Koti, Hyderabad, Telangana</p>
            </div>
          </div>
          {configured&&enabled?<SubmitForm action="/api/contact" button="Send message"><label>Name<input name="name" required maxLength={120}/></label><label>Email<input name="email" type="email" required maxLength={254}/></label><label>Subject<input name="subject" maxLength={160}/></label><label>Message<textarea name="message" required minLength={10} maxLength={3000} rows={5}/></label></SubmitForm>:<div className="empty-state"><h2>{enabled?'Contact options are being confirmed':'Online forms are being prepared'}</h2><p>{enabled?'The form is disabled until the Society’s privacy notice and secure database are configured. No message data is collected.':'Online enquiries will open after the Society approves the privacy and operational arrangements.'}</p></div>}
        </div>
        <section className="contact-resources" aria-labelledby="pharmacology-links-heading">
          <span className="eyebrow">Further reading</span>
          <h2 id="pharmacology-links-heading">Pharmacology and medicine-safety resources</h2>
          <p>Selected public resources from external organisations. These are not Society social-media accounts or endorsements.</p>
          <ul>{pharmacologyLinks.map(link=><li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label} <span aria-hidden="true">↗</span></a><small>{link.description}</small></li>)}</ul>
        </section>
      </div>
    </section>
  </>;
}
