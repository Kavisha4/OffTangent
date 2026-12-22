import {createRemoteJWKSet, jwtVerify} from 'jose';

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const sessionCookie = '__Host-ot-session';
const nonceCookie = '__Host-ot-nonce';
const cookie = (name, value, age) => name + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=' + age;
const token = () => crypto.randomUUID() + crypto.randomUUID();
const read = (request, name) => (request.headers.get('Cookie') || '').split('; ').find(v => v.startsWith(name + '='))?.slice(name.length+1);
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
}
export async function sessionOwner(request, env) {
  const value = read(request, sessionCookie);
  if (!value) return null;
  return env.DB.prepare('SELECT owner FROM sessions WHERE id=? AND expires>unixepoch()').bind(await digest(value)).first('owner');
}
export async function authRoute(request, env, path) {
  const client = env.GOOGLE_CLIENT_ID || '';
  if (path === '/login' && request.method === 'GET') {
    const nonce = token();
    const configured = /^[\w.-]+\.apps\.googleusercontent\.com$/.test(client);
    const content = configured ? '<div id="google"></div><p id="status" role="status"></p>' : '<p>Google sign-in is awaiting activation. Please check back soon.</p>';
    const script = configured ? `<script>function init(){google.accounts.id.initialize({client_id:${JSON.stringify(client)},nonce:${JSON.stringify(nonce)},callback:async({credential})=>{try{const res=await fetch('/auth/google',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({credential})});if(!res.ok)throw Error();location.replace('/member')}catch{document.querySelector('#status').textContent='Sign-in failed. Refresh this page and try again.'}}});google.accounts.id.renderButton(document.querySelector('#google'),{theme:'filled_black',size:'large',shape:'pill'})}</script><script async src="https://accounts.google.com/gsi/client" onload="init()"></script>` : '';
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Join Off Tangent</title><link rel="stylesheet" href="/studio-auth.css"><body class="auth-shell"><header><a href="/" class="studio-brand"><i>↗</i> Off Tangent</a></header><main class="auth-card"><aside class="stage-art" aria-hidden="true"><em>Speaker<br/>access.</em></aside><section><small>MEMBER SIGN-IN</small><h1>Welcome to<br/>Off Tangent.</h1><p>Sign in to discover calls, save opportunities, and track your submissions.</p>${content}<a class="back" href="/">← Back to community home</a></section></main></body>${script}</html>`, {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Set-Cookie':cookie(nonceCookie,nonce,600)}});
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==new URL(request.url).origin)return new Response('Forbidden',{status:403});
  if(path==='/auth/logout'){
    const value=read(request,sessionCookie);
    if(value)await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(await digest(value)).run();
    return new Response(null,{status:204,headers:{'Set-Cookie':cookie(sessionCookie,'',0)}});
  }
  if(path!=='/auth/google'||!client)return new Response('Sign-in unavailable',{status:503});
  let owner;
  try {
    const {credential}=await request.json();
    const {payload}=await jwtVerify(credential,keys,{algorithms:['RS256'],audience:client,issuer:['https://accounts.google.com','accounts.google.com'],requiredClaims:['exp','sub','nonce']});
    if(!payload.sub || payload.nonce!==read(request,nonceCookie))throw Error();
    owner='google:'+payload.sub;
  } catch {return new Response('Invalid sign-in',{status:401})}
  const value=token(), age=604800;
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires<=unixepoch()'),env.DB.prepare('INSERT INTO sessions VALUES(?,?,unixepoch()+?)').bind(await digest(value),owner,age)]);
  const headers=new Headers({'Cache-Control':'no-store'});
  headers.append('Set-Cookie',cookie(sessionCookie,value,age));
  headers.append('Set-Cookie',cookie(nonceCookie,'',0));
  return new Response(null,{status:204,headers});
}
