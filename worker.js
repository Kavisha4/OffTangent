import feed from './database/feed.json';

import {authRoute, clearSession, sessionOwner} from './google-auth.js';

import {InputError, readObject, protect, profileInput, validSaved, validWorkspace} from './request-security.js';

export default {
  async fetch(request,env) {
    const path=new URL(request.url).pathname;
    const privateRoute=path==='/login' || path.startsWith('/auth/') || /^\/member(?:\/|$)/.test(path);
    try { return protect(await route(request,env),privateRoute); }
    catch(error) {
      if (!(error instanceof InputError)) console.error('Request failed',error?.name);
      return protect(new Response(error instanceof InputError ? error.message : 'Request failed.',
        {status:error instanceof InputError ? error.status : 500}),true);
    }
  }
};
async function route(request,env) {
    const url = new URL(request.url);
    if (['GET','HEAD'].includes(request.method) && ['/', '/index.html', '/login'].includes(url.pathname)) {
      if (await sessionOwner(request, env)) {
        return new Response(null, {status:302, headers:{Location:'/member','Cache-Control':'private, no-store',Vary:'Cookie'}});
      }
      if (url.pathname !== '/login') {
        const asset = await env.ASSETS.fetch(request);
        const page = new Response(asset.body, asset);
        page.headers.set('Cache-Control','private, no-store');
        page.headers.append('Vary','Cookie');
        return page;
      }
    }
    if(url.pathname === "/login" || url.pathname.startsWith("/auth/")) return authRoute(request, env, url.pathname);
    if (!/^\/member(?:\/|$)/.test(url.pathname)) return env.ASSETS.fetch(request);
    const owner = await sessionOwner(request,env);
    if (!owner) return url.pathname==='/member'
      ? Response.redirect(new URL('/login',url),302)
      : new Response('Sign in required',{status:401});
    if (url.pathname === '/member') return env.ASSETS.fetch(new Request(new URL('/', url)));
    if (url.pathname === '/member/talks' && request.method === 'GET') {
      const {results}=await env.DB.prepare('SELECT id,title,abstract,revision FROM talks WHERE owner=? ORDER BY title COLLATE NOCASE,id').bind(owner).all();
      return Response.json(results);
    }
    if (url.pathname === '/member/feed'  && request.method === 'GET') {
      return Response.json(feed, {headers:{'Cache-Control':'private, no-store'}});
    }
    if (url.pathname === '/member/desk-state' && request.method === 'GET') {
      const row = await env.DB.prepare('SELECT data,revision FROM speaker_desks WHERE owner=?').bind(owner).first();
      return Response.json({state:row ? JSON.parse(row.data) : null, revision:row?.revision ?? 0}, {headers:{'Cache-Control':'no-store'}});
    }
    if (url.pathname === '/member/api'  && request.method === 'GET') {
      const profile = await env.DB.prepare('SELECT data FROM profiles WHERE owner=?').bind(owner).first();
      const saved = await env.DB.prepare('SELECT url,title,deadline,status,notes FROM saved WHERE owner=? ORDER BY rowid DESC').bind(owner).all();
      const {results:picks}=await env.DB.prepare('SELECT url,note,at FROM community_picks ORDER BY at DESC LIMIT 250').all();
      return Response.json({picks,profile: profile ? JSON.parse(profile.data) : null, saved: saved.results, catalog: feed.opportunities}, {headers:{'Cache-Control':'private, no-store'}});
    }
    if (url.pathname === '/member/export' && request.method === 'GET') {
      const rows=async(sql)=>(await env.DB.prepare(sql).bind(owner).all()).results;
      const [profile]=await rows('SELECT data FROM profiles WHERE owner=?');
      const [desk]=await rows('SELECT data FROM speaker_desks WHERE owner=?');
      return Response.json({exported:new Date().toISOString(),profile:profile?JSON.parse(profile.data):null,
        saved:await rows('SELECT url,title,deadline,status,notes FROM saved WHERE owner=?'),
        talks:await rows('SELECT title,abstract FROM talks WHERE owner=?'),
        desk:desk?JSON.parse(desk.data):null},{headers:{'Content-Disposition':'attachment; filename="off-tangent-data.json"'}});
    }
    if (request.method !== 'POST' || request.headers.get('Origin') !== url.origin) return new Response('Forbidden',{status:403});
    const data = await readObject(request,url.pathname==='/member/desk-state' ? 1800000 : 131072);
    if (url.pathname === '/member/desk-state') {
      const {state,revision}=data;
      if (!Number.isSafeInteger(revision) || revision<0 || !validWorkspace(state?.desk) || !validWorkspace(state?.community)) return new Response('Invalid desk',{status:400});
      const json=JSON.stringify(state);
      const change=revision===0
        ? await env.DB.prepare('INSERT OR IGNORE INTO speaker_desks(owner,revision,data) VALUES(?,1,?)').bind(owner,json).run()
        : await env.DB.prepare('UPDATE speaker_desks SET data=?, revision=revision+1 WHERE owner=? AND revision=?').bind(json,owner,revision).run();
      if(!change.meta.changes)return new Response('Your desk changed in another tab. Reload to use the latest version.',{status:409});
      return Response.json({revision:revision+1});
    }
    if (url.pathname === '/member/talks' || url.pathname === '/member/talks/remove') {
      const {id,title,abstract,revision}=data;
      if(typeof id!=='string' || !/^[a-f0-9-]{36}$/i.test(id) || !Number.isSafeInteger(revision) || revision<0)
        return new Response('Invalid talk.',{status:400});
      let statement;
      if(url.pathname.endsWith('/remove')){
        statement=env.DB.prepare('DELETE FROM talks WHERE owner=? AND id=? AND revision=?').bind(owner,id,revision);
      } else {
        if(typeof title!=='string' || !title.trim() || title.length>500 || typeof abstract!=='string' || abstract.length>24000)
          return new Response('Enter a title (up to 500 characters) and an abstract of up to 24,000 characters.',{status:400});
        statement=revision===0
          ? env.DB.prepare('INSERT OR IGNORE INTO talks VALUES(?,?,?,?,1)').bind(owner,id,title.trim(),abstract)
          : env.DB.prepare('UPDATE talks SET title=?,abstract=?,revision=revision+1 WHERE owner=? AND id=? AND revision=?').bind(title.trim(),abstract,owner,id,revision);
      }
      if(!(await statement.run()).meta.changes)return new Response('This version is no longer current. Refresh before editing.',{status:409});
      return new Response(null,{status:204});
    }
    if (url.pathname === '/member/profile') {
      await env.DB.prepare('INSERT INTO profiles(owner,data) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data').bind(owner,JSON.stringify(profileInput(data))).run();
    } else if (['/member/save','/member/edit'].includes(url.pathname) && validSaved(data)) {
      const statement = url.pathname.endsWith('/edit') ? 'UPDATE saved SET title=?,status=?,deadline=?,notes=? WHERE owner=? AND url=?' : 'INSERT OR IGNORE INTO saved(title,status,deadline,notes,owner,url) VALUES(?,?,?,?,?,?)';
      const result = await env.DB.prepare(statement).bind(data.title,data.status,data.deadline,data.notes,owner,data.url).run();
      if(!result.meta.changes)return new Response('This entry already exists or could not be updated.',{status:409});
    } else if (url.pathname === '/member/unsave' && typeof data.url === 'string') {
      await env.DB.prepare('DELETE FROM saved WHERE owner=? AND url=?').bind(owner,data.url).run();
    } else if (url.pathname === '/member/delete-account' && data.confirm === 'DELETE') {
      await env.DB.batch(['community_picks','speaker_desks','saved','talks','profiles','sessions']
        .map(table=>env.DB.prepare('DELETE FROM '+table+' WHERE owner=?').bind(owner)));
      return new Response(null,{status:204,headers:{'Set-Cookie':clearSession}});
    } else return new Response('Invalid request',{status:400});
    return new Response(null,{status:204});
}
