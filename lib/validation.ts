export function text(value:FormDataEntryValue|null,max=200){return typeof value==='string'?value.trim().slice(0,max):''}
export function validEmail(value:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)}
export function validPhone(value:string){return /^[+\d][\d\s()-]{7,19}$/.test(value)}
export function validDateOnly(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const parsed=new Date(`${value}T00:00:00.000Z`);return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value&&value>='1900-01-01'&&value<=new Date().toISOString().slice(0,10)}
