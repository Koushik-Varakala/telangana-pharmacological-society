type Notification={subject:string;text:string;additionalRecipients?:string[];replyTo?:string};
export async function notifySociety({subject,text,additionalRecipients=[],replyTo}:Notification){const apiKey=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM,to=[...new Set([process.env.EMAIL_TO,...additionalRecipients].map(value=>value?.trim()).filter((value):value is string=>Boolean(value)))];if(!apiKey||!from||!to.length)return {sent:false};const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{authorization:`Bearer ${apiKey}`,'content-type':'application/json'},body:JSON.stringify({from,to,subject,text,...(replyTo?{reply_to:replyTo}:{})}),cache:'no-store'});return {sent:response.ok}}

type ApplicantEmailResult='accepted'|'not_configured'|'failed';
function escapeHtml(value:string){return value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]||char))}
export async function sendMembershipVerificationEmail({name,email,membershipId}:{name:string;email:string;membershipId:string}):Promise<ApplicantEmailResult>{
  const apiKey=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM;
  if(!apiKey||!from)return 'not_configured';
  const safeName=escapeHtml(name);
  const siteUrl=(process.env.NEXT_PUBLIC_SITE_URL||'https://www.telanganapharmacologicalsociety.com').replace(/\/$/,'');
  const logoUrl=`${siteUrl}/images/tps-emblem.png`;
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',
    headers:{authorization:`Bearer ${apiKey}`,'content-type':'application/json'},
    body:JSON.stringify({
      from,to:[email],subject:'Your TPS membership registration has been verified',
      text:`Dear ${name},\n\nThe Telangana Pharmacological Society has verified your membership registration application.\n\nYour TPS registration ID: ${membershipId}\n\nThis confirms that your registration application has been received and verified; membership approval remains subject to the Society's process.\n\nRegards,\nTelangana Pharmacological Society`,
      html:`<!doctype html><html><body style="margin:0;background:#f1f5f3;font-family:Arial,Helvetica,sans-serif;color:#18334b"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f1f5f3"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #dce5e0"><tr><td style="padding:28px 32px;border-bottom:1px solid #e3eae6"><img src="${logoUrl}" width="76" height="76" alt="Telangana Pharmacological Society emblem" style="display:block;object-fit:contain"><p style="margin:16px 0 0;color:#248d85;font-size:12px;font-weight:bold;letter-spacing:2px">TELANGANA PHARMACOLOGICAL SOCIETY</p></td></tr><tr><td style="padding:32px"><p style="margin:0 0 12px;font-size:16px">Dear ${safeName},</p><h1 style="margin:0 0 18px;font-size:26px;line-height:1.25">Your registration is verified</h1><p style="margin:0 0 16px;color:#536575;font-size:15px;line-height:1.7">The Society has reviewed and verified your membership registration application.</p><div style="padding:18px;margin:0 0 16px;background:#eff6f2;border-left:3px solid #248d85"><p style="margin:0 0 6px;color:#536575;font-size:12px">YOUR TPS REGISTRATION ID</p><strong style="color:#18334b;font-size:21px;letter-spacing:1px">${membershipId}</strong></div><p style="margin:0;padding:16px;background:#f7f9f8;color:#536575;font-size:14px;line-height:1.7">This confirms that your registration application has been received and verified. Any final membership approval remains subject to the Society’s process.</p><p style="margin:24px 0 0;color:#536575;font-size:14px;line-height:1.7">Regards,<br><strong style="color:#18334b">Telangana Pharmacological Society</strong></p></td></tr><tr><td style="padding:18px 32px;background:#18334b;color:#d9e5e4;font-size:12px">Telangana Pharmacological Society · Official website</td></tr></table></td></tr></table></body></html>`,
    }),
    cache:'no-store',
    signal:AbortSignal.timeout(10000),
  });
  return response.ok?'accepted':'failed';
}
