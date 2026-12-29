// Refresh the member CFP feed and the public "Featured calls" from a `speak discover` export:
//   node scripts/update-feed.mjs path/to/open-cfps.json
// Only the public fields below are kept, so personal fit scores and notes never reach the repo.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const FIELDS=['page_id','key','event','cfp_url','event_url','discovery_source','deadline','deadline_tz','event_start','event_end','location','country','format','theme','tracks','eligibility','travel_covered','accommodation_covered','submission_requirements','speaker_support','status','verified_note','verified_on'];
const webUrl=v=>/^https?:\/\/\S+$/i.test(v??'');

export function publicFeed(raw){
 const opportunities=raw.opportunities.filter(o=>o.event?.trim()&&webUrl(o.cfp_url)).map(o=>({
  ...Object.fromEntries(FIELDS.map(k=>[k,o[k]??(k==='page_id'?null:'')])),page_id:null
 }));
 return {generated_at:raw.generated_at,source:raw.source,min_score:raw.min_score??50,submissions:[],opportunities};
}
/** Up to `limit` real calls with time left to apply, one per country first so the page looks varied. */
export function featured(feed,limit=9){
 const from=new Date(Date.parse(feed.generated_at)+14*864e5).toISOString().slice(0,10);
 const open=feed.opportunities.filter(o=>o.deadline>=from&&o.location&&o.event_start)
  .sort((a,b)=>a.deadline.localeCompare(b.deadline)||a.event.localeCompare(b.event));
 const first=new Map();
 for(const o of open){const place=o.format==='Online'?'Online':o.country;if(!first.has(place))first.set(place,o)}
 const lead=[...first.entries()].sort(([a],[b])=>(b==='India')-(a==='India')||(b==='Online')-(a==='Online')).map(([,o])=>o);
 const pairs=name=>{const w=name.toLowerCase().split(/[^a-z]+/).filter(Boolean);return w.slice(1).map((x,i)=>w[i]+' '+x)};
 const used=new Set(),chosen=[];
 for(const o of new Set([...lead,...open])){
  if(chosen.length===limit)break;
  if(pairs(o.event).some(p=>used.has(p)))continue; // skip sister events of the same series
  pairs(o.event).forEach(p=>used.add(p));chosen.push(o);
 }
 return chosen
  .map(o=>({event:o.event,location:o.location,deadline:o.deadline,url:o.cfp_url}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const root=new URL('../',import.meta.url);
 const feed=publicFeed(JSON.parse(readFileSync(process.argv[2],'utf8')));
 if(feed.opportunities.length<50)throw Error('Only '+feed.opportunities.length+' calls in this export; refusing to replace the feed.');
 const preview=featured(feed);
 writeFileSync(new URL('database/feed.json',root),JSON.stringify(feed,null,2)+'\n');
 writeFileSync(new URL('src/data/preview.json',root),JSON.stringify(preview,null,1)+'\n');
 console.log(feed.opportunities.length+' calls, '+preview.length+' featured');
}
