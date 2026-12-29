import {useCallback,useEffect,useRef,useState} from 'react';
import App from './App';
import {fresh,type AppState} from './lib/store';
import {feedToCfp} from './data/feed';
import {cfpKey} from './data/agent';
import {defaultTasks} from './data/sample';
import type {MemberProfile,Cfp,Stage} from './types';
import type {Saved} from './lib/planner';
import {webLink} from './lib/url';

/** One bad row must never stop the whole desk from saving. */
function savable(state:AppState):AppState{
 const clean=(cfps:Cfp[])=>cfps.map(c=>({...c,name:c.name.trim()?c.name:'Untitled event',cfpUrl:webLink(c.cfpUrl)}));
 return {...state,desk:{...state.desk,cfps:clean(state.desk.cfps)},community:{...state.community,cfps:clean(state.community.cfps)}};
}
/** What is worth saving. Moving between pages is not, and saving it would make other devices look out of date. */
const content=({mode,view,views,...rest}:AppState)=>JSON.stringify(savable(rest as AppState));
const forget=(url:string)=>fetch('/member/unsave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})}).catch(()=>{});

export default function SpeakerDesk({profile,saved,catalog}:{profile:MemberProfile;saved:Saved[];catalog:Cfp[]}) {
 const [initial,setInitial]=useState<AppState|null>(null);
 const [version,setVersion]=useState(0);
 const [message,setMessage]=useState('');
 const [selected,setSelected]=useState<string|null>(null);
 const stored=useRef('');
 const revision=useRef(0), pending=useRef<AppState|null>(null), writing=useRef(false), conflict=useRef(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   const res=await fetch('/member/desk-state');
   if(!res.ok)throw Error('Could not open your speaker desk.');
   const data=await res.json();
   if(!active)return;
   const state:AppState=data.state??fresh();
   const before=data.state?content(data.state):'';
   const target=new URLSearchParams(location.hash.slice(1)).get('proposal');
   const eligible=saved;
   if(!data.state)state.community.profile=profile;
   for(const row of eligible){
    // Removed on an older version: finish removing it so the member can save it again later.
    if(state.desk.dismissed?.includes(cfpKey(row.url))){
     state.desk.dismissed=state.desk.dismissed.filter(k=>k!==cfpKey(row.url));
     await forget(row.url);
     continue;
    }
    let c=state.desk.cfps.find(c=>c.cfpUrl===row.url);
    if(!c){
     const source=catalog.find(c=>c.cfpUrl===row.url)??feedToCfp({page_id:null,event:row.title,cfp_url:row.url});
     const stage=(row.status==='Interested'?'Shortlisted':row.status) as Stage;
     c={...source,stage,cfpClose:row.deadline??'',tasks:defaultTasks(stage),notes:{...source.notes,freeform:row.notes}};
     state.desk.cfps.push(c);
    }
    if(row.url===target){
     state.mode='desk';state.view='apply';state.views.desk='apply';setSelected(c.id);
    }
   }
   revision.current=data.revision;
   stored.current=before;
   setInitial(state);
  }
  load().catch(e=>{if(active)setMessage(e.message)});
  return ()=>{active=false};
 },[profile,saved,catalog]);
 const flush=useCallback(async()=>{
  if(writing.current||conflict.current)return;
  writing.current=true;
  try{
   while(pending.current){
    const state=pending.current;
    pending.current=null;
    setMessage('Saving…');
    try{
     const res=await fetch('/member/desk-state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state:savable(state),revision:revision.current})});
     if(res.status===409){conflict.current=true;throw Error('This desk was updated on another device.')}
     if(res.status===401)throw Error('You were signed out. Sign in from another tab, then retry.');
     if(!res.ok)throw Error('Could not save your desk.');
     revision.current=(await res.json()).revision;
     stored.current=content(state);
    }catch(e){pending.current??=state;throw e}
   }
   setMessage('Saved');
  }catch(e){setMessage(e instanceof Error?e.message:'Could not save your desk.')}
  finally{writing.current=false}
 },[]);
 // Coming back to this tab: pick up changes made on another device before editing on top of them.
 useEffect(()=>{
  const refresh=async()=>{
   if(document.hidden||writing.current||pending.current||conflict.current)return;
   try{
    const res=await fetch('/member/desk-state');
    if(!res.ok)return;
    const data=await res.json();
    if(data.state&&data.revision>revision.current&&!writing.current&&!pending.current){
     revision.current=data.revision;stored.current=content(data.state);setInitial(data.state);setVersion(v=>v+1);setMessage('Updated from your other device');
    }
   }catch{/* offline: keep working, the next save reports it */}
  };
  document.addEventListener('visibilitychange',refresh);
  return ()=>document.removeEventListener('visibilitychange',refresh);
 },[]);
 const loadLatest=()=>{pending.current=null;location.reload()};
 const persist=useCallback((state:AppState)=>{
  if(!pending.current&&!writing.current&&content(state)===stored.current)return;
  pending.current=state;void flush();
 },[flush]);
 useEffect(()=>{
  const guard=(event:BeforeUnloadEvent)=>{if(writing.current||pending.current){event.preventDefault();event.returnValue=''}};
  window.addEventListener('beforeunload',guard);
  return ()=>window.removeEventListener('beforeunload',guard);
 },[]);
 return <div className="speaker-desk"><div className="desk-toolbar"><a href="/member">← Member home</a><span role="status">{message}</span>{pending.current&&!writing.current&&!conflict.current&&<button onClick={flush}>Retry save</button>}{conflict.current&&<button onClick={()=>{if(confirm('Load the newer version? Changes you made here since the last save will be lost. Copy anything you need first.'))loadLatest()}}>Load latest version</button>}</div>
 {initial?<App key={version} onRemoved={forget} selected={selected} initial={initial} persist={persist}/>:<p className="p-5">{message||'Opening speaker desk…'}</p>}</div>;
}
