import feed from './database/feed.json';

import {authRoute, sessionOwner} from './google-auth.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if(url.pathname === "/login" || url.pathname.startsWith("/auth/")) return authRoute(request, env, url.pathname);
    if (!/^\/member(?:\/|$)/.test(url.pathname)) return env.ASSETS.fetch(request);
    const owner = await sessionOwner(request,env);
    if (!owner) return url.pathname==='/member'
      ? Response.redirect(new URL('/login',url),302)
      : new Response('Sign in required',{status:401});
    if (url.pathname === '/member') return env.ASSETS.fetch(new Request(new URL('/', url)));
    if (url.pathname === '/member/api' && request.method === 'GET') {
      const profile = await env.DB.prepare('SELECT data FROM profiles WHERE owner=?').bind(owner).first();
      const saved = await env.DB.prepare('SELECT url,title,deadline,status,notes FROM saved WHERE owner=? ORDER BY rowid DESC').bind(owner).all();
      return Response.json({profile: profile ? JSON.parse(profile.data) : null, saved: saved.results, catalog: feed.opportunities}, {headers:{'Cache-Control':'private, no-store'}});
    }
    if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin) return new Response('Forbidden',{status:403});
    const data = await request.json();
    if (url.pathname === '/member/profile' && data.name?.trim() && Array.isArray(data.interests)) {
      await env.DB.prepare('INSERT INTO profiles(owner,data) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data').bind(owner,JSON.stringify(data)).run();
    } else if (['/member/save','/member/edit'].includes(url.pathname) && /^https?:\/\//i.test(data.url) && data.title?.trim() && ['Interested','Drafting','Submitted','Accepted','Rejected'].includes(data.status)) {
      const statement = url.pathname.endsWith('/edit') ? 'UPDATE saved SET title=?,status=?,deadline=?,notes=? WHERE owner=? AND url=?' : 'INSERT OR IGNORE INTO saved(title,status,deadline,notes,owner,url) VALUES(?,?,?,?,?,?)';
      const result = await env.DB.prepare(statement).bind(data.title,data.status,data.deadline,data.notes,owner,data.url).run();
      if(!result.meta.changes)return new Response('This entry already exists or could not be updated.',{status:409});
    } else return new Response('Invalid request',{status:400});
    return new Response(null,{status:204});
  }
};
