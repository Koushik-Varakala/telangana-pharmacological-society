export function publicFormsEnabled(){
  return process.env.NODE_ENV!=='production'||process.env.PUBLIC_FORMS_ENABLED==='true';
}
export function membershipApplicationsEnabled(){
  return process.env.NODE_ENV!=='production'||(
    publicFormsEnabled()&&
    process.env.MEMBERSHIP_PRIVACY_APPROVED==='true'&&
    process.env.MEMBERSHIP_OPERATIONS_APPROVED==='true'
  );
}

const requests=new Map<string,{count:number;resetAt:number}>();
export function allowRequest(key:string,limit=8,windowMs=60_000){
  const now=Date.now();
  for(const [entry,value] of requests)if(value.resetAt<=now)requests.delete(entry);
  const current=requests.get(key);
  if(!current||current.resetAt<=now){requests.set(key,{count:1,resetAt:now+windowMs});return true;}
  if(current.count>=limit)return false;
  current.count+=1;return true;
}
export function submissionGuard(request:Request,scope:string){
  if(!publicFormsEnabled())return {status:503,message:'Online forms are temporarily unavailable while the Society completes its privacy and operations review.'} as const;
  if(scope.startsWith('membership')&&!membershipApplicationsEnabled())return {status:503,message:'Membership applications are paused until the Society approves the privacy notice and application operations.'} as const;
  const forwarded=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const address=forwarded||request.headers.get('x-real-ip')||'unknown';
  if(!allowRequest(`${scope}:${address}`,5,60_000))return {status:429,message:'Too many submissions. Please wait a minute and try again.'} as const;
  return null;
}

export function isSameOriginRequest(request:Request){
  const origin=request.headers.get('origin');
  if(!origin)return false;
  try{return new URL(origin).origin===new URL(request.url).origin;}catch{return false;}
}

export async function readBoundedFormData(request:Request,maxBytes=64*1024){
  const declaredLength=Number(request.headers.get('content-length')||0);
  if(declaredLength>maxBytes)throw new RangeError('Request body is too large.');
  const reader=request.body?.getReader();
  if(!reader)throw new Error('Request body is missing.');
  const chunks:Uint8Array[]=[];
  let byteLength=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    byteLength+=value.byteLength;
    if(byteLength>maxBytes){await reader.cancel();throw new RangeError('Request body is too large.');}
    chunks.push(value);
  }
  const headers=new Headers(request.headers);
  headers.delete('content-length');
  const bytes=new Uint8Array(byteLength);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const bodyBuffer=new ArrayBuffer(byteLength);
  new Uint8Array(bodyBuffer).set(bytes);
  return new Request(request.url,{method:'POST',headers,body:new Blob([bodyBuffer])}).formData();
}

export function isKnownTestEvent(event:{slug?:string|null;title?:string|null;venue?:string|null}){
  return event.slug==='test-event'&&event.title?.trim().toLowerCase()==='test event'&&event.venue?.trim().toLowerCase()==='hyderabd test';
}

export function isPastEvent(event:{starts_at?:string|null;ends_at?:string|null},now=Date.now()){
  const end=event.ends_at||event.starts_at;
  return Boolean(end&&new Date(end).getTime()<now);
}
