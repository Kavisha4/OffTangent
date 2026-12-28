import {useState,useEffect,lazy,Suspense} from 'react';

import Landing from './Landing';
import {feedToCfp} from './data/feed';
import {CATEGORIES,NO_FILTERS,type Filters} from './types';
import {today} from './lib/dates';
import {matches} from './lib/filter';
import {AskBar,ExploreList} from './components/Explore';
import {EMPTY_PROFILE,INTERESTS,rank} from './lib/match';
import type {MemberProfile,Cfp} from './types';
import './portal.css';

const SpeakerDesk=lazy(()=>import('./SpeakerDesk'));
import {proposalLink,type Saved} from './lib/planner';
import {TalkLibrary} from './components/TalkLibrary';
import {DeadlinePlanner} from './components/DeadlinePlanner';
const statuses=['Interested','Drafting','Submitted','Accepted','Rejected'];
const supportFilters = [
 ['travel','Travel funded (full or partial)'],['stay','Accommodation covered'],
 ['remote','Online or hybrid'],['soon','Closing within 7 days'],
 ['firstTime','First-time friendly'],['apac','India / APAC'],
] as const;
function Brand({onHome}:{onHome:()=>void}){
 return <a href="/member" className="studio-brand" aria-label="Off Tangent member home" onClick={event=>{
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   onHome();
 }}><i aria-hidden="true">↗</i> Off Tangent</a>}
export default function Portal(){
 return location.pathname==='/member'?<Member/>:<Landing/>;
}
function Member(){
 const [profile,P]=useState<MemberProfile|null>(null),[draft,D]=useState(EMPTY_PROFILE),[catalog,C]=useState<Cfp[]>([]),[saved,S]=useState<Saved[]>([]),[tab,T]=useState('For you'),[ready,R]=useState(false),[msg,M]=useState('');
 useEffect(()=>{
  let live=true;
  fetch('/member/api').then(async response=>{
   if(!response.ok || !response.headers.get('content-type')?.includes('application/json'))throw Error('Your workspace could not load. Sign in again and retry.');
   const data=await response.json();
   if(live){P(data.profile);S(data.saved);
    const picks=new Map<string,{note:string;at:number}>();
    for(const pick of data.picks??[])if(!picks.has(pick.url))picks.set(pick.url,{note:pick.note,at:pick.at});
    C(data.catalog.map(feedToCfp).map((c:Cfp)=>({...c,pick:picks.get(c.cfpUrl)})).filter((c:Cfp)=>!c.cfpClose||c.cfpClose>=today()));R(true)}
  }).catch(error=>{if(live)M(error.message)});
  return ()=>{live=false};
 },[]);
 async function write(path:string,body:unknown){
  try{const response=await fetch('/member/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw Error(await response.text());return true}
  catch(error){M(error instanceof Error?error.message:'Unable to save');return false}
 }
 async function save(row:Saved,edit=false){
  if(await write(edit?'edit':'save',row)){S(old=>[row,...old.filter(x=>x.url!==row.url)]);M('Saved to My CFPs.')}
 }
 const add=(c:Cfp)=>save({url:c.cfpUrl,title:c.name,status:'Interested',deadline:c.cfpClose||null,notes:''});
 const have=new Set(catalog.filter(c=>saved.some(s=>s.url===c.cfpUrl)).map(c=>c.key||c.id));
 const tabs=['For you','Open CFPs','My CFPs','My Talks','Premium'];
 const descriptions:Record<string,string>={
  'For you':'Calls selected for your speaking interests and experience.',
  'Open CFPs':'Browse open calls and save the ones you want to pursue.',
  'My CFPs':'Manage your submissions, deadlines, and talk notes.',
  'My Talks':'Your reusable titles and abstracts. Copy a talk into a CFP in Speaker Desk, then tailor it for that event.',
  Premium:'A preview of upcoming tools for speakers.'
 };
 const [filters,setFilters]=useState(NO_FILTERS);
 const [editing,setEditing]=useState(false);
 const hits=catalog.filter(c=>matches(c,filters));
 const signOut=async()=>{
  try{const r=await fetch('/auth/logout',{method:'POST'});if(!r.ok)throw Error();location.replace('/')}
  catch{M('Could not log out. Try again.')}
 };
 if(ready && profile && new URLSearchParams(location.search).get('view')==='desk'){
  return <Suspense fallback={<p role="status">Loading speaker desk…</p>}><SpeakerDesk profile={profile} saved={saved} catalog={catalog}/></Suspense>;
 }
 return <div className="studio">
  <header className="studio-bar"><Brand onHome={()=>{T('For you');setEditing(false);M('');window.scrollTo(0,0)}}/><div>{profile&&<button className="account" onClick={()=>{D(profile);setEditing(true);M('')}}><b>{profile.name.trim().slice(0,1)}</b>{profile.name}</button>}<button onClick={signOut}>Log out</button></div></header>
  <main className="studio-body">
  {msg&&<p role="status" className="notice">{msg}</p>}
  {!ready?<p role="status">{msg?'':'Loading workspace…'}</p>:!profile||editing?<div className="profile-layout"><aside className="stage-art"><em>Speaker<br/>profile.</em></aside><form className="sheet" onSubmit={async e=>{e.preventDefault();if(await write('profile',draft)){P(draft);setEditing(false)}}}><small>SPEAKER PROFILE</small><h2>Your speaker profile</h2>{(['name','headline'] as const).map(k=><label key={k}>{k==='name'?'Your name':'LinkedIn headline'}<input required value={draft[k]} onChange={e=>D({...draft,[k]:e.target.value})}/></label>)}<label>Speaking experience<select value={draft.level} onChange={e=>D({...draft,level:e.target.value as MemberProfile['level']})}><option value="first">First talk</option><option value="some">A few talks</option><option value="experienced">Experienced speaker</option></select></label><label>Where can you speak?<select value={draft.where} onChange={e=>D({...draft,where:e.target.value as MemberProfile['where']})}><option value="anywhere">Anywhere</option><option value="india">India</option><option value="apac">Asia Pacific</option><option value="online">Online</option></select></label><fieldset><legend>Topics you’re interested in</legend>{INTERESTS.map(t=><label key={t.id}><input type="checkbox" checked={draft.interests.includes(t.id)} onChange={e=>D({...draft,interests:e.target.checked?[...draft.interests,t.id]:draft.interests.filter(x=>x!==t.id)})}/> {t.label}</label>)}</fieldset><button className="primary">Save speaker profile ↗</button>{editing&&<button type="button" className="outline" onClick={()=>setEditing(false)}>Cancel</button>}</form></div>:<div className="studio-layout">
   <aside className="rail"><small>YOUR WORKSPACE</small><nav aria-label="Workspace">{tabs.map((x,i)=><button key={x} aria-current={tab===x?'page':undefined} onClick={()=>{T(x);M('')}}><i aria-hidden="true">{['✦','▦','▤','▥','◇'][i]}</i>{x}{x==='My CFPs'&&<span>{saved.length}</span>}</button>)}<a className="desk-link" href="/member?view=desk">Speaker desk ↗</a></nav></aside>
   <section className="studio-panel" key={tab}>
    <header className="view-head"><div><small>SPEAKER WORKSPACE</small><h1>{tab}</h1><p>{descriptions[tab]}</p></div><i aria-hidden="true" className="head-print"/></header>
    {tab==='For you'&&<DeadlinePlanner saved={saved}/>}
    {tab==='Open CFPs'&&<section aria-label="CFP filters" className="cfp-filters">
      <AskBar query={filters.query} onQuery={query=>setFilters(f=>({...f,query}))} count={hits.length} total={catalog.length}/>
      <label>Category<select value={filters.category} onChange={e=>setFilters({...filters,category:e.target.value as Filters['category']})}>
        <option value="all">All categories</option>{CATEGORIES.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
      </select></label>
      <div className="filter-options">{supportFilters.map(([key,label])=><button key={key} aria-pressed={filters[key]} onClick={()=>setFilters(f=>({...f,[key]:!f[key]}))}>{label}</button>)}</div>
      <footer><span role="status">{hits.length} of {catalog.length} open CFPs</span>{(filters.query||filters.category!=='all'||supportFilters.some(([key])=>filters[key]))&&<button onClick={()=>setFilters(NO_FILTERS)}>Clear all filters</button>}</footer>
    </section>}
    {tab==='My Talks'?<TalkLibrary/>:tab==='Premium'?<div className="cards">{['Fit scores','Talk drafting help','Deadline reminders'].map(x=><article key={x}><small>PREMIUM · LOCKED</small><h3>{x}</h3></article>)}</div>:tab==='My CFPs'?<><form className="add" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),url=new URL(String(f.get('url')));if(!['https:','http:'].includes(url.protocol))return M('Enter a web link.');void save({url:url.href,title:String(f.get('title')||url.hostname),status:'Interested',deadline:null,notes:''})}}><input name="title" placeholder="Event name (optional)" aria-label="Event name"/><input required type="url" name="url" placeholder="https://conference.com/cfp" aria-label="CFP link"/><button className="primary">Add CFP</button></form>{!saved.length&&<p>Your saved calls will appear here.</p>}{saved.map(s=><form className="record" key={s.url} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void save({...s,status:String(f.get('status')),deadline:String(f.get('deadline'))||null,notes:String(f.get('notes'))},true)}}><h3><a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a></h3><label>Status<select name="status" defaultValue={s.status}>{statuses.map(x=><option key={x}>{x}</option>)}</select></label><label>Deadline<input name="deadline" type="date" defaultValue={s.deadline??''}/></label><label>Notes<textarea name="notes" defaultValue={s.notes}/></label><div className="record-actions"><button className="outline">Save changes</button><a href={proposalLink(s)}>Open proposal ↗</a></div></form>)}</>:<ExploreList cfps={tab==='For you'?rank(catalog,profile,12).map(x=>x.cfp):hits} have={have} onAdd={add} addLabel="Save CFP"/>}
   </section></div>}</main></div>
}
