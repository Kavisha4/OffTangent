export class InputError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function readObject(request, limit) {
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new InputError(415, 'Send JSON.');
  if (Number(request.headers.get('Content-Length')) > limit)
    throw new InputError(413, 'Request is too large.');
  const reader = request.body?.getReader();
  if (!reader) throw new InputError(400, 'Missing data.');
  const decoder = new TextDecoder();
  let bytes = 0, text = '';
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) { await reader.cancel(); throw new InputError(413,'Request is too large.'); }
      text += decoder.decode(value,{stream:true});
    }
  } finally { reader.releaseLock(); }
  let data;
  try { data = JSON.parse(text + decoder.decode()); } catch { throw new InputError(400,'Invalid JSON.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new InputError(400,'Expected an object.');
  return data;
}

const str = (value,max) => typeof value === 'string' && value.length <= max;
const name = value => str(value,500) && !!value.trim();
function webUrl(value) {
  if (!str(value,8192)) return false;
  try {
    const url = new URL(value);
    return ['https:','http:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}
export function profileInput(data) {
  const {name:displayName,headline,interests,level,where,linkedin=''} = data;
  if (!name(displayName) || !str(headline,4096) || !str(linkedin,2048) ||
      !Array.isArray(interests) || interests.length > 64 || !interests.every(i=>str(i,100)) ||
      !['first','some','experienced'].includes(level) || !['india','apac','online','anywhere'].includes(where))
    throw new InputError(400,'Check your profile fields.');
  return {name:displayName.trim(),headline,interests,level,where,linkedin};
}
export function validSaved(data) {
  const date = data.deadline;
  return webUrl(data.url) && name(data.title) && str(data.notes,65536) &&
    (date === null || (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0,10)===date)) &&
    ['Interested','Drafting','Submitted','Accepted','Rejected'].includes(data.status);
}
export function validWorkspace(w) {
  return Array.isArray(w?.cfps) && Array.isArray(w.feed) &&
    w.cfps.every(c=>c && name(c.id) && name(c.name) && (c.cfpUrl==='' || webUrl(c.cfpUrl)) &&
      Array.isArray(c.tasks) && Array.isArray(c.tags) && c.notes && typeof c.notes.abstract==='string');
}
export function protect(response, privateRoute) {
  const out=new Response(response.body,response);
  out.headers.set('X-Content-Type-Options','nosniff');
  out.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  out.headers.set('X-Frame-Options','DENY');
  out.headers.set('Cross-Origin-Opener-Policy','same-origin-allow-popups');
  if(privateRoute)out.headers.set('Cache-Control','private, no-store');
  if(out.headers.get('Content-Type')?.includes('text/html')){
    out.headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://accounts.google.com; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  }
  return out;
}
