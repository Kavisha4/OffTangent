import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const {outputFiles}=await build({entryPoints:['worker.js'],bundle:true,format:'esm',write:false});
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('database/setup.sql','utf8'));
 const prepared=(query,args=[])=>{
  const stmt=db.prepare(query);
  return {
   bind:(...args)=>prepared(query,args),
   all:()=>({results:stmt.all(...args)}),
   first:key=>{const row=stmt.get(...args);return key?row?.[key]:row},
   run:()=>({meta:stmt.run(...args)})
  };
 };
 for(const user of ['first','second']){
  db.prepare('INSERT INTO sessions VALUES(?,?,unixepoch()+300)').run(createHash('sha256').update(user).digest('hex'),user);
 }
 const origin='https://example.test';
 return (path,user,body,source=origin)=>worker.fetch(new Request(origin+path,{
  method:body?'POST':'GET',headers:{Origin:source,Cookie:'__Host-ot-session='+user,'Content-Type':'application/json'},
  body:body&&JSON.stringify(body)
 }),{DB:{prepare:prepared,batch:list=>list.map(s=>s.run())}});
}
test('saved records, profile and logout are scoped to the member',async()=>{
 const call=fixture(),row={url:'https://example.org/cfp',title:'Conference',status:'Drafting',deadline:null,notes:'private'};
 assert.equal((await call('/member/save','first',row)).status,204);
 assert.equal((await call('/member/profile','first',{name:'Speaker',headline:'Developer',interests:['ai'],where:'online',level:'first'})).status,204);
 assert.equal((await call('/member/save','first',row)).status,409);
 assert.equal((await call('/member/edit','second',row)).status,409);
 const second=await(await call('/member/api','second')).json();
 assert.equal(second.profile,null);assert.deepEqual(second.saved,[]);
 assert.equal((await call('/member/edit','first',{...row,status:'Submitted'})).status,204);
 assert.equal((await call('/auth/logout','first',{})).status,204);
 assert.equal((await call('/member/api','first')).status,401);
});
test('desk revisions prevent stale saves and are isolated per account',async()=>{
 const call=fixture(),state={desk:{cfps:[],feed:[]},community:{cfps:[],feed:[]}};
 const save=revision=>call('/member/desk-state','first',{revision,state});
 assert.equal((await save(0)).status,200);assert.equal((await save(0)).status,409);
 assert.equal((await save(1)).status,200);
 assert.equal((await(await call('/member/desk-state','second')).json()).state,null);
 assert.equal((await(await call('/member/desk-state','first')).json()).revision,2);
});
test('private routes enforce session, origin and input limits',async()=>{
 const call=fixture();
 assert.equal((await call('/member/feed','absent')).status,401);
 assert.equal((await call('/member/save','first',{},'https://other.test')).status,403);
 assert.equal((await call('/member/profile','first',{name:3})).status,400);
 assert.equal((await call('/member/save','first',{notes:'x'.repeat(150000)})).status,413);
});
test('talks are private, versioned and removable only by their owner',async()=>{
 const call=fixture(),row={id:crypto.randomUUID(),revision:0,title:'Systems',abstract:'Private abstract'};
 assert.equal((await call('/member/talks','first',row)).status,204);
 assert.deepEqual(await(await call('/member/talks','second')).json(),[]);
 assert.equal((await call('/member/talks/remove','second',{...row,revision:1})).status,409);
 assert.equal((await call('/member/talks','first',{...row,revision:1,title:'Revised'})).status,204);
 assert.equal((await call('/member/talks','first',{...row,revision:1})).status,409);
 assert.equal((await(await call('/member/talks','first')).json())[0].title,'Revised');
 assert.equal((await call('/member/talks/remove','first',{...row,revision:2})).status,204);
 assert.deepEqual(await(await call('/member/talks','first')).json(),[]);
});
test('a removed call can be saved again, and only by its owner',async()=>{
 const call=fixture(),row={url:'https://example.org/again',title:'Conference',status:'Interested',deadline:null,notes:''};
 assert.equal((await call('/member/save','first',row)).status,204);
 assert.equal((await call('/member/unsave','second',{url:row.url})).status,204);
 assert.equal((await(await call('/member/api','first')).json()).saved.length,1);
 assert.equal((await call('/member/unsave','first',{url:row.url})).status,204);
 assert.equal((await call('/member/save','first',row)).status,204);
});
test('members can export and delete their own data without touching others',async()=>{
 const call=fixture(),row={url:'https://example.org/cfp',title:'Conference',status:'Interested',deadline:null,notes:'mine'};
 const state={desk:{cfps:[],feed:[]},community:{cfps:[],feed:[]}};
 for(const user of ['first','second']){
  await call('/member/save',user,row);
  await call('/member/desk-state',user,{revision:0,state});
  await call('/member/talks',user,{id:crypto.randomUUID(),revision:0,title:'Talk',abstract:''});
 }
 const copy=await(await call('/member/export','first')).json();
 assert.equal(copy.saved.length,1);assert.equal(copy.talks.length,1);assert.deepEqual(copy.desk,state);
 assert.equal((await call('/member/delete-account','first',{})).status,400);
 assert.equal((await call('/member/delete-account','first',{confirm:'DELETE'},'https://other.test')).status,403);
 const gone=await call('/member/delete-account','first',{confirm:'DELETE'});
 assert.equal(gone.status,204);assert.match(gone.headers.get('Set-Cookie'),/Max-Age=0/);
 assert.equal((await call('/member/api','first')).status,401);
 const other=await(await call('/member/export','second')).json();
 assert.equal(other.saved.length,1);assert.equal(other.talks.length,1);
});
