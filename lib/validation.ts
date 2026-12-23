export function text(value:FormDataEntryValue|null,max=200){return typeof value==='string'?value.trim().slice(0,max):''}
export function validEmail(value:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)}
export function validPhone(value:string){return /^[+\d][\d\s()-]{7,19}$/.test(value)}
export function validDateOnly(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const parsed=new Date(`${value}T00:00:00.000Z`);return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<=new Date().toISOString().slice(0,10)}

export function membershipApplicationValidationError(input:{fullName:string;email:string;phone:string;designation:string;institution:string;categoryId:string;gender:string;dateOfBirth:string;tsmc:string;workingAddress:string;permanentAddress:string;consent:boolean;eligibilityConfirmed:boolean}){
  if(!input.fullName)return 'Enter your full name.';
  if(!validEmail(input.email))return 'Enter a valid email address.';
  if(!validPhone(input.phone))return 'Enter a valid mobile number, including country code if needed.';
  if(!input.categoryId)return 'Choose a membership category.';
  if(!['female','male','prefer_not_to_say'].includes(input.gender))return 'Choose a gender option, or select “Prefer not to say”.';
  if(!validDateOnly(input.dateOfBirth))return 'Enter a valid date of birth that is not in the future.';
  if(!input.designation)return 'Enter your designation.';
  if(!input.institution)return 'Enter your college, institution or employer.';
  if(input.tsmc.length>80)return 'TSMC registration number must be 80 characters or fewer.';
  if(input.workingAddress.length<8)return 'Enter a working or college address with at least 8 characters.';
  if(input.workingAddress.length>1000)return 'Working or college address must be 1,000 characters or fewer.';
  if(input.permanentAddress.length<8)return 'Enter a permanent address with at least 8 characters.';
  if(input.permanentAddress.length>1000)return 'Permanent address must be 1,000 characters or fewer.';
  if(!input.eligibilityConfirmed)return 'Confirm that you meet the MD Pharmacology eligibility requirement.';
  if(!input.consent)return 'Give consent for the Society to review your application and contact you.';
  return null;
}
