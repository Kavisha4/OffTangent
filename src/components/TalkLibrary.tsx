import {useEffect,useState} from 'react';

interface Talk {id:string;title:string;abstract:string;revision:number}
function useTalks(){
 const [talks,setTalks]=useState<Talk[]>([]);
 const [status,setStatus]=useState('Loading talks…');
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/member/talks',{signal:controller.signal}).then(async r=>{
   if(!r.ok)throw Error();
   setTalks(await r.json());setStatus('');
  }).catch(()=>{if(!controller.signal.aborted)setStatus('Could not load your library. Refresh to retry.')});
  return ()=>controller.abort();
 },[]);
 return {talks,setTalks,status,setStatus};
}

export function TalkLibrary(){
 const {talks,setTalks,status,setStatus}=useTalks();
 const [draft,edit]=useState<Talk|null>(null);
 const [busy,setBusy]=useState(false);
 async function write(talk:Talk,remove=false){
  setBusy(true);
  try{
   const r=await fetch(remove?'/member/talks/remove':'/member/talks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(talk)});
   if(!r.ok)throw Error(await r.text());
   setTalks(old=>{
    const next=old.filter(x=>x.id!==talk.id);
    if(!remove)next.push({...talk,title:talk.title.trim(),revision:talk.revision+1});
    return next.sort((a,b)=>a.title.localeCompare(b.title));
   });
   edit(null);setStatus(remove?'Talk removed.':'Talk saved.');
  }catch(e){setStatus(e instanceof Error?e.message:'Could not save.')}
  finally{setBusy(false)}
 }
 return <section>
  <p role="status">{status}</p>
  {draft?<form className="record" onSubmit={e=>{e.preventDefault();void write(draft)}}>
   <label>Talk title<input required maxLength={500} value={draft.title} onChange={e=>edit({...draft,title:e.target.value})}/></label>
   <label>Abstract<textarea rows={6} maxLength={24000} value={draft.abstract} onChange={e=>edit({...draft,abstract:e.target.value})}/></label>
   <div className="record-actions"><button disabled={busy} className="primary">Save talk</button><button disabled={busy} type="button" onClick={()=>edit(null)}>Cancel</button></div>
  </form>:<button className="primary" disabled={busy||status==='Loading talks…'} onClick={()=>edit({id:crypto.randomUUID(),revision:0,title:'',abstract:''})}>New talk</button>}
  {talks.map(t=><article key={t.id} className="record"><h3>{t.title}</h3><p style={{gridColumn:'1/-1',whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{t.abstract}</p><div className="record-actions"><button className="outline" disabled={busy||!!draft} onClick={()=>edit(t)}>Edit talk</button><button disabled={busy||!!draft} onClick={()=>{if(confirm('Remove this library talk? Existing CFP copies will remain.'))void write(t,true)}}>Remove</button></div></article>)}
 </section>;
}

export function UseLibraryTalk({copy,hasDraft}:{copy:(t:Talk)=>void;hasDraft:boolean}){
 const {talks,status}=useTalks();
 const [id,choose]=useState('');
 const selected=talks.find(t=>t.id===id);
 if(!talks.length)return <p className="text-[12px] text-slate">{status||'Save reusable titles and abstracts in My Talks.'}</p>;
 return <div className="flex flex-wrap items-end gap-2"><label>My Talks<select className="block rounded-sm border border-line p-2" value={id} onChange={e=>choose(e.target.value)}><option value="">Choose a saved talk</option>{talks.map(t=><option value={t.id} key={t.id}>{t.title}</option>)}</select></label>
 <button className="rounded-sm border border-line p-2" disabled={!selected} onClick={()=>{if(selected&&(!hasDraft||confirm('Replace this proposal’s title and abstract with a copy of the selected talk?'))){copy(selected);choose('')}}}>Copy into proposal</button></div>;
}
