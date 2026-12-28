import {useCallback,useEffect,useRef,useState} from 'react';
import App from './App';
import {fresh,type AppState} from './lib/store';
import {feedToCfp} from './data/feed';
import {cfpKey} from './data/agent';
import {defaultTasks} from './data/sample';
import type {MemberProfile,Cfp,Stage} from './types';
import type {Saved} from './lib/planner';

export default function SpeakerDesk({profile,saved,catalog}:{profile:MemberProfile;saved:Saved[];catalog:Cfp[]}) {
 const [initial,setInitial]=useState<AppState|null>(null);
 const [message,setMessage]=useState('');
 const [selected,setSelected]=useState<string|null>(null);
 const revision=useRef(0), pending=useRef<AppState|null>(null), writing=useRef(false), conflict=useRef(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   const res=await fetch('/member/desk-state');
   if(!res.ok)throw Error('Could not open your speaker desk.');
   const data=await res.json();
   if(!active)return;
   const state:AppState=data.state??fresh();
   const target=new URLSearchParams(location.hash.slice(1)).get('proposal');
   const eligible=saved;
   if(!data.state)state.community.profile=profile;
   for(const row of eligible){
    if(state.desk.dismissed?.includes(cfpKey(row.url)))continue;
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
     const res=await fetch('/member/desk-state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({state,revision:revision.current})});
     if(res.status===409){conflict.current=true;throw Error(await res.text())}
     if(!res.ok)throw Error('Could not save your desk.');
     revision.current=(await res.json()).revision;
    }catch(e){pending.current??=state;throw e}
   }
   setMessage('Saved');
  }catch(e){setMessage(e instanceof Error?e.message:'Could not save your desk.')}
  finally{writing.current=false}
 },[]);
 const persist=useCallback((state:AppState)=>{pending.current=state;void flush()},[flush]);
 useEffect(()=>{
  const guard=(event:BeforeUnloadEvent)=>{if(writing.current||pending.current){event.preventDefault();event.returnValue=''}};
  window.addEventListener('beforeunload',guard);
  return ()=>window.removeEventListener('beforeunload',guard);
 },[]);
 return <div className="speaker-desk"><div className="desk-toolbar"><a href="/member">← Member home</a><span role="status">{message}</span>{pending.current&&!writing.current&&!conflict.current&&<button onClick={flush}>Retry save</button>}</div>
 {initial?<App selected={selected} initial={initial} persist={persist}/>:<p className="p-5">{message||'Opening speaker desk…'}</p>}</div>;
}
